// Almacén del portal conectado a db.ts (Supabase Postgres cuando hay variables de entorno,
// o archivo local data/portal.json en desarrollo local).
import type { Milestone } from "../types/contracts.js";
import type { Evidencia, EstadoEvidencia, HitoId, NuevaEvidencia, NuevaSolicitud, ProgresoUsuario, Rol, Solicitud, UsuarioCuenta } from "../types/portal.js";
import { reviewEvidence, revisarPropuesta } from "../services/aiAssistant.js";
import { detectPII } from "../services/evidence.js";
import { db } from "./db.js";
import { revisarEvidenciaIA } from "./reviewHandler.js";

export class PortalError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const HITOS: HitoId[] = ["M1", "M2", "M3"];

function requerir(condicion: boolean, mensaje: string) {
  if (!condicion) throw new PortalError(400, mensaje);
}

async function buscarSolicitud(id: string): Promise<Solicitud> {
  const s = await db.obtenerSolicitud(id);
  if (!s) throw new PortalError(404, "No existe la solicitud.");
  return s;
}

const esFecha = (f: string | undefined) => /^\d{4}-\d{2}-\d{2}$/.test(f ?? "");

// La fundación ve todo. El usuario ve los proyectos abiertos y sus propias propuestas.
export async function listarSolicitudes(rol: string, usuario: string): Promise<Solicitud[]> {
  const todas = await db.listarSolicitudes();
  if (rol === "fundacion") return todas;
  return todas.filter((s) => (s.estado !== "pendiente" && s.estado !== "rechazada") || s.creadaPor === usuario);
}

// Fundación: crea solicitudes abiertas. Usuario: propone un proyecto que queda pendiente de aprobación.
export async function crearSolicitud(rol: string, usuario: string, datos: NuevaSolicitud): Promise<Solicitud> {
  requerir(!!datos.titulo?.trim(), "Falta el título.");
  requerir(HITOS.includes(datos.hito), "El hito debe ser M1, M2 o M3.");
  requerir(Number.isFinite(datos.montoCOP) && datos.montoCOP > 0, "El monto debe ser mayor a cero.");
  requerir(esFecha(datos.fechaLimite), "La fecha límite debe tener formato AAAA-MM-DD.");
  const descripcion = (datos.descripcion ?? "").trim();
  const esFundacion = rol === "fundacion";
  if (!esFundacion) requerir(descripcion.length >= 40, "Describe el proyecto con al menos 40 caracteres: qué harán y para quién.");
  const issues = detectPII(`${datos.titulo} ${descripcion}`);
  if (issues.length) throw new PortalError(422, "El texto contiene datos personales: " + issues.join(" "));

  const monto = Math.round(datos.montoCOP);
  const solicitud: Solicitud = {
    id: await db.siguienteId("SOL"),
    titulo: datos.titulo.trim().slice(0, 120),
    descripcion: descripcion.slice(0, 600),
    categoria: (datos.categoria ?? "Otro proyecto verde").slice(0, 80),
    hito: datos.hito,
    montoCOP: monto,
    fechaLimite: datos.fechaLimite,
    estado: esFundacion ? "abierta" : "pendiente",
    origen: esFundacion ? "fundacion" : "usuario",
    creadaPor: esFundacion ? "fundacion" : usuario,
    creadaEn: new Date().toISOString(),
    revisionIA: esFundacion ? null : revisarPropuesta(datos.titulo, descripcion, monto),
    notaFundacion: null,
  };
  return db.insertarSolicitud(solicitud);
}

export async function aprobarSolicitud(id: string): Promise<Solicitud> {
  const s = await buscarSolicitud(id);
  requerir(s.estado === "pendiente", "Solo se aprueban propuestas pendientes.");
  const updated = await db.actualizarSolicitud(id, { estado: "abierta" });
  return updated ?? s;
}

export async function rechazarSolicitud(id: string, nota: string): Promise<Solicitud> {
  const s = await buscarSolicitud(id);
  requerir(s.estado === "pendiente", "Solo se rechazan propuestas pendientes.");
  const updated = await db.actualizarSolicitud(id, {
    estado: "rechazada",
    notaFundacion: nota.trim().slice(0, 300) || null,
  });
  return updated ?? s;
}

// La fundación ve todos los comprobantes; el usuario solo los suyos.
export async function listarEvidencias(solicitudId: string, rol: string, usuario: string): Promise<Evidencia[]> {
  await buscarSolicitud(solicitudId);
  const rows = await db.listarEvidencias(solicitudId);
  return rows.filter((e) => rol === "fundacion" || e.usuario === usuario);
}

export async function enviarEvidencia(solicitudId: string, usuario: string, datos: NuevaEvidencia): Promise<Evidencia> {
  const solicitud = await buscarSolicitud(solicitudId);
  requerir(solicitud.estado === "abierta" || solicitud.estado === "con_evidencia", "Esta solicitud no está recibiendo comprobantes.");
  requerir(!!datos.proveedor?.trim(), "Falta el nombre del proveedor.");
  requerir(!!datos.concepto?.trim(), "Falta el concepto del gasto.");
  requerir(esFecha(datos.fecha), "La fecha debe tener formato AAAA-MM-DD.");
  requerir(Number.isFinite(datos.totalCOP) && datos.totalCOP > 0, "El total debe ser mayor a cero.");
  requerir((datos.descripcion ?? "").trim().length >= 20, "Describe el gasto con al menos 20 caracteres.");
  const issues = detectPII(`${datos.descripcion} ${datos.concepto}`);
  if (issues.length) throw new PortalError(422, "El texto contiene datos personales: " + issues.join(" "));

  const texto = `${datos.descripcion} ${datos.concepto}`;
  const milestone: Milestone = { id: solicitud.hito, title: solicitud.titulo, amountCOP: solicitud.montoCOP, status: "evidencia_enviada" };
  // Primero Claude (si el servidor tiene clave); si no, revisión local por reglas.
  const revisionIA = (await revisarEvidenciaIA(solicitud.titulo, solicitud.montoCOP, texto)) ?? reviewEvidence(milestone, texto);
  const evidencia: Evidencia = {
    id: await db.siguienteId("EVD"),
    solicitudId,
    usuario,
    proveedor: datos.proveedor.trim().slice(0, 120),
    nit: (datos.nit ?? "").trim().slice(0, 20),
    fecha: datos.fecha,
    concepto: datos.concepto.trim().slice(0, 200),
    totalCOP: Math.round(datos.totalCOP),
    descripcion: datos.descripcion.trim().slice(0, 1000),
    hashArchivo: datos.hashArchivo ?? null,
    archivoUrl: datos.archivoUrl ?? null,
    estado: "pendiente",
    revisionIA,
    notaFundacion: null,
    enviadaEn: new Date().toISOString(),
  };
  const guardada = await db.insertarEvidencia(evidencia);
  if (solicitud.estado === "abierta") await db.actualizarSolicitud(solicitudId, { estado: "con_evidencia" });
  return guardada;
}

export async function decidirEvidencia(evidenciaId: string, decision: EstadoEvidencia, nota: string): Promise<Evidencia> {
  requerir(decision === "aprobada" || decision === "rechazada", "La decisión debe ser aprobada o rechazada.");
  const updated = await db.actualizarEvidencia(evidenciaId, {
    estado: decision,
    notaFundacion: nota.trim().slice(0, 300) || null,
  });
  if (!updated) throw new PortalError(404, "No existe el comprobante.");
  return updated;
}

async function hashClave(email: string, clave: string): Promise<string> {
  const data = new TextEncoder().encode(`renova:${email.toLowerCase()}:${clave}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function registrarUsuario(email: string, nombre: string, clave: string): Promise<UsuarioCuenta> {
  const correo = email.trim().toLowerCase();
  requerir(correo.includes("@") && correo.includes("."), "Escribe un correo válido.");
  requerir(clave.length >= 4, "La contraseña debe tener al menos 4 caracteres.");
  const existente = await db.buscarUsuario(correo);
  if (existente) throw new PortalError(409, "Este correo ya está registrado. Inicia sesión con tu contraseña.");

  const rol: Rol = correo.endsWith("@reciclandosonrisas.org") ? "fundacion" : "usuario";
  const nombreLimpio = (nombre.trim() || correo.split("@")[0]).slice(0, 60);
  const passwordHash = await hashClave(correo, clave);
  const creado = await db.crearUsuario({
    email: correo,
    nombre: nombreLimpio,
    passwordHash,
    rol,
    createdAt: new Date().toISOString(),
  });
  return { email: creado.email, nombre: creado.nombre, rol: creado.rol, createdAt: creado.createdAt };
}

export async function ingresarUsuario(email: string, clave: string): Promise<UsuarioCuenta> {
  const correo = email.trim().toLowerCase();
  requerir(correo.includes("@"), "Escribe un correo válido.");
  requerir(clave.length >= 1, "Escribe tu contraseña.");
  const existente = await db.buscarUsuario(correo);
  if (existente) {
    const hash = await hashClave(correo, clave);
    if (hash !== existente.passwordHash) throw new PortalError(401, "Contraseña incorrecta para este correo.");
    return { email: existente.email, nombre: existente.nombre, rol: existente.rol, createdAt: existente.createdAt };
  }
  // Si el correo no estaba registrado aún, lo crea automáticamente para que recuerde su avance.
  return registrarUsuario(correo, correo.split("@")[0], clave.length >= 4 ? clave : clave.padEnd(4, "0"));
}

export async function obtenerProgresoUsuario(email: string): Promise<ProgresoUsuario | null> {
  requerir(!!email.trim(), "Falta el correo de sesión.");
  return db.obtenerProgreso(email);
}

export async function guardarProgresoUsuario(progreso: ProgresoUsuario): Promise<ProgresoUsuario> {
  requerir(!!progreso.email?.trim(), "Falta el correo de sesión.");
  return db.guardarProgreso(progreso);
}

export async function subirArchivoUsuario(ownerEmail: string, filename: string, mimeType: string, dataBase64: string): Promise<{ url: string; filename: string }> {
  requerir(!!filename?.trim(), "Falta el nombre del archivo.");
  requerir(!!dataBase64?.trim(), "Falta el contenido del archivo.");
  const cleanB64 = dataBase64.includes(",") ? dataBase64.split(",")[1] : dataBase64;
  const raw = atob(cleanB64);
  if (raw.length > 4_000_000) throw new PortalError(413, "El archivo supera el límite de 4 MB.");
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return db.guardarArchivo(ownerEmail || "anonimo", filename, mimeType || "application/octet-stream", bytes);
}
