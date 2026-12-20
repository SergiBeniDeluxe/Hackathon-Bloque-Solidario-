// Almacén del portal en memoria. En Vercel cada instancia tiene su propia memoria y los datos
// se reinician al redeployar; para persistencia real hace falta una base de datos.
import type { Milestone } from "../types/contracts";
import type { Evidencia, EstadoEvidencia, HitoId, NuevaEvidencia, NuevaSolicitud, Solicitud } from "../types/portal";
import { reviewEvidence, revisarPropuesta } from "../services/aiAssistant";
import { detectPII } from "../services/evidence";
import { revisarEvidenciaIA } from "./reviewHandler";

export class PortalError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const HITOS: HitoId[] = ["M1", "M2", "M3"];
const SEMILLA: Solicitud[] = [
  { id: "SOL-0001", titulo: "Compra de tambores para el taller", descripcion: "Instrumentos para el grupo de la escuela de música.", categoria: "Educación ambiental", hito: "M1", montoCOP: 500000, fechaLimite: "2026-12-31", estado: "abierta", origen: "fundacion", creadaPor: "fundacion", creadaEn: "2026-12-19T09:00:00.000Z", revisionIA: null, notaFundacion: null },
  { id: "SOL-0002", titulo: "Equipo de sonido para las presentaciones", descripcion: "Parlantes y micrófono para la presentación de cierre.", categoria: "Educación ambiental", hito: "M2", montoCOP: 250000, fechaLimite: "2027-01-15", estado: "abierta", origen: "fundacion", creadaPor: "fundacion", creadaEn: "2026-12-19T09:05:00.000Z", revisionIA: null, notaFundacion: null },
];

let solicitudes: Solicitud[] = JSON.parse(JSON.stringify(SEMILLA));
let evidencias: Evidencia[] = [];
const contadores: Record<string, number> = { SOL: 3, EVD: 1 };
const nuevoId = (prefijo: string) => `${prefijo}-${String(contadores[prefijo]++).padStart(4, "0")}`;

function requerir(condicion: boolean, mensaje: string) {
  if (!condicion) throw new PortalError(400, mensaje);
}

function buscarSolicitud(id: string): Solicitud {
  const s = solicitudes.find((x) => x.id === id);
  if (!s) throw new PortalError(404, "No existe la solicitud.");
  return s;
}

const esFecha = (f: string | undefined) => /^\d{4}-\d{2}-\d{2}$/.test(f ?? "");

// La fundación ve todo. El usuario ve los proyectos abiertos y sus propias propuestas.
export async function listarSolicitudes(rol: string, usuario: string): Promise<Solicitud[]> {
  if (rol === "fundacion") return [...solicitudes];
  return solicitudes.filter((s) => (s.estado !== "pendiente" && s.estado !== "rechazada") || s.creadaPor === usuario);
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
    id: nuevoId("SOL"),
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
  solicitudes.push(solicitud);
  return solicitud;
}

export async function aprobarSolicitud(id: string): Promise<Solicitud> {
  const s = buscarSolicitud(id);
  requerir(s.estado === "pendiente", "Solo se aprueban propuestas pendientes.");
  s.estado = "abierta";
  return s;
}

export async function rechazarSolicitud(id: string, nota: string): Promise<Solicitud> {
  const s = buscarSolicitud(id);
  requerir(s.estado === "pendiente", "Solo se rechazan propuestas pendientes.");
  s.estado = "rechazada";
  s.notaFundacion = nota.trim().slice(0, 300) || null;
  return s;
}

// La fundación ve todos los comprobantes; el usuario solo los suyos.
export async function listarEvidencias(solicitudId: string, rol: string, usuario: string): Promise<Evidencia[]> {
  buscarSolicitud(solicitudId);
  return evidencias.filter((e) => e.solicitudId === solicitudId && (rol === "fundacion" || e.usuario === usuario));
}

export async function enviarEvidencia(solicitudId: string, usuario: string, datos: NuevaEvidencia): Promise<Evidencia> {
  const solicitud = buscarSolicitud(solicitudId);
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
    id: nuevoId("EVD"),
    solicitudId,
    usuario,
    proveedor: datos.proveedor.trim().slice(0, 120),
    nit: (datos.nit ?? "").trim().slice(0, 20),
    fecha: datos.fecha,
    concepto: datos.concepto.trim().slice(0, 200),
    totalCOP: Math.round(datos.totalCOP),
    descripcion: datos.descripcion.trim().slice(0, 1000),
    hashArchivo: datos.hashArchivo ?? null,
    estado: "pendiente",
    revisionIA,
    notaFundacion: null,
    enviadaEn: new Date().toISOString(),
  };
  evidencias.push(evidencia);
  if (solicitud.estado === "abierta") solicitud.estado = "con_evidencia";
  return evidencia;
}

export async function decidirEvidencia(evidenciaId: string, decision: EstadoEvidencia, nota: string): Promise<Evidencia> {
  requerir(decision === "aprobada" || decision === "rechazada", "La decisión debe ser aprobada o rechazada.");
  const evidencia = evidencias.find((e) => e.id === evidenciaId);
  if (!evidencia) throw new PortalError(404, "No existe el comprobante.");
  evidencia.estado = decision;
  evidencia.notaFundacion = nota.trim().slice(0, 300) || null;
  return evidencia;
}
