// Almacén del backend de demostración. Guarda en data/portal.json (solo servidor de desarrollo),
// así los datos sobreviven a reinicios. En producción se reemplaza por una base de datos.
import type { Milestone } from "../types/contracts";
import type { Evidencia, EstadoEvidencia, HitoId, NuevaEvidencia, NuevaSolicitud, Solicitud } from "../types/portal";
import { reviewEvidence } from "../services/aiAssistant";
import { detectPII } from "../services/evidence";
import { revisarEvidenciaIA } from "./reviewHandler";

export class PortalError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Fs = {
  existsSync(p: string): boolean;
  readFileSync(p: string, enc: string): string;
  writeFileSync(p: string, data: string): void;
  mkdirSync(p: string, opts: { recursive: boolean }): void;
};
type Datos = { solicitudes: Solicitud[]; evidencias: Evidencia[]; contadores: Record<string, number> };

const HITOS: HitoId[] = ["M1", "M2", "M3"];
const SEMILLA: Datos = {
  solicitudes: [
    { id: "SOL-0001", titulo: "Compra de tambores para el taller", descripcion: "Instrumentos para el grupo de la escuela de música.", hito: "M1", montoCOP: 500000, fechaLimite: "2026-12-31", estado: "abierta", creadaEn: "2026-12-19T09:00:00.000Z" },
    { id: "SOL-0002", titulo: "Equipo de sonido para las presentaciones", descripcion: "Parlantes y micrófono para la presentación de cierre.", hito: "M2", montoCOP: 250000, fechaLimite: "2027-01-15", estado: "abierta", creadaEn: "2026-12-19T09:05:00.000Z" },
  ],
  evidencias: [],
  contadores: { SOL: 3, EVD: 1 },
};

let datos: Datos | null = null;
let fsMod: Fs | null = null;
let rutaArchivo = "";

// Carga Node solo en tiempo de ejecución (sin tipos de Node en el proyecto).
async function prepararAlmacen(): Promise<void> {
  if (datos) return;
  try {
    const nombreFs = "node:" + "fs";
    const nombrePath = "node:" + "path";
    fsMod = (await import(/* @vite-ignore */ nombreFs)) as Fs;
    const path = (await import(/* @vite-ignore */ nombrePath)) as { join(...p: string[]): string };
    const cwd = (globalThis as unknown as { process?: { cwd(): string } }).process?.cwd() ?? ".";
    rutaArchivo = path.join(cwd, "data", "portal.json");
    if (fsMod.existsSync(rutaArchivo)) {
      datos = JSON.parse(fsMod.readFileSync(rutaArchivo, "utf8")) as Datos;
      return;
    }
  } catch {
    fsMod = null; // sin acceso a disco: los datos quedan solo en memoria
  }
  datos = structuredClone(SEMILLA);
}

async function guardar(): Promise<void> {
  if (!fsMod || !datos) return;
  try {
    const dir = rutaArchivo.slice(0, rutaArchivo.lastIndexOf("/"));
    fsMod.mkdirSync(dir, { recursive: true });
    fsMod.writeFileSync(rutaArchivo, JSON.stringify(datos, null, 2));
  } catch {
    // Si no se puede escribir, la demo sigue funcionando en memoria.
  }
}

async function almacen(): Promise<Datos> {
  await prepararAlmacen();
  return datos as Datos;
}

function requerir(condicion: boolean, mensaje: string) {
  if (!condicion) throw new PortalError(400, mensaje);
}

const nuevoId = (d: Datos, prefijo: string) => `${prefijo}-${String(d.contadores[prefijo]++).padStart(4, "0")}`;

function buscarSolicitud(d: Datos, id: string): Solicitud {
  const s = d.solicitudes.find((x) => x.id === id);
  if (!s) throw new PortalError(404, "No existe la solicitud.");
  return s;
}

export async function listarSolicitudes(): Promise<Solicitud[]> {
  return [...(await almacen()).solicitudes];
}

export async function crearSolicitud(datosNuevos: NuevaSolicitud): Promise<Solicitud> {
  const d = await almacen();
  requerir(!!datosNuevos.titulo?.trim(), "Falta el título de la solicitud.");
  requerir(HITOS.includes(datosNuevos.hito), "El hito debe ser M1, M2 o M3.");
  requerir(Number.isFinite(datosNuevos.montoCOP) && datosNuevos.montoCOP > 0, "El monto debe ser mayor a cero.");
  requerir(/^\d{4}-\d{2}-\d{2}$/.test(datosNuevos.fechaLimite ?? ""), "La fecha límite debe tener formato AAAA-MM-DD.");
  const solicitud: Solicitud = {
    id: nuevoId(d, "SOL"),
    titulo: datosNuevos.titulo.trim().slice(0, 120),
    descripcion: (datosNuevos.descripcion ?? "").trim().slice(0, 600),
    hito: datosNuevos.hito,
    montoCOP: Math.round(datosNuevos.montoCOP),
    fechaLimite: datosNuevos.fechaLimite,
    estado: "abierta",
    creadaEn: new Date().toISOString(),
  };
  d.solicitudes.push(solicitud);
  await guardar();
  return solicitud;
}

// La fundación ve todos los comprobantes; el usuario solo los suyos.
export async function listarEvidencias(solicitudId: string, rol: string, usuario: string): Promise<Evidencia[]> {
  const d = await almacen();
  buscarSolicitud(d, solicitudId);
  return d.evidencias.filter((e) => e.solicitudId === solicitudId && (rol === "fundacion" || e.usuario === usuario));
}

export async function enviarEvidencia(solicitudId: string, usuario: string, datosNuevos: NuevaEvidencia): Promise<Evidencia> {
  const d = await almacen();
  const solicitud = buscarSolicitud(d, solicitudId);
  requerir(solicitud.estado !== "aprobada", "Esta solicitud ya está aprobada.");
  requerir(!!datosNuevos.proveedor?.trim(), "Falta el nombre del proveedor.");
  requerir(!!datosNuevos.concepto?.trim(), "Falta el concepto del gasto.");
  requerir(/^\d{4}-\d{2}-\d{2}$/.test(datosNuevos.fecha ?? ""), "La fecha debe tener formato AAAA-MM-DD.");
  requerir(Number.isFinite(datosNuevos.totalCOP) && datosNuevos.totalCOP > 0, "El total debe ser mayor a cero.");
  requerir((datosNuevos.descripcion ?? "").trim().length >= 20, "Describe el gasto con al menos 20 caracteres.");
  const issues = detectPII(`${datosNuevos.descripcion} ${datosNuevos.concepto}`);
  if (issues.length) throw new PortalError(422, "El texto contiene datos personales: " + issues.join(" "));

  const texto = `${datosNuevos.descripcion} ${datosNuevos.concepto}`;
  const milestone: Milestone = { id: solicitud.hito, title: solicitud.titulo, amountCOP: solicitud.montoCOP, status: "evidencia_enviada" };
  // Primero Claude (si el servidor tiene clave); si no, revisión local por reglas.
  const revisionIA = (await revisarEvidenciaIA(solicitud.titulo, solicitud.montoCOP, texto)) ?? reviewEvidence(milestone, texto);
  const evidencia: Evidencia = {
    id: nuevoId(d, "EVD"),
    solicitudId,
    usuario,
    proveedor: datosNuevos.proveedor.trim().slice(0, 120),
    nit: (datosNuevos.nit ?? "").trim().slice(0, 20),
    fecha: datosNuevos.fecha,
    concepto: datosNuevos.concepto.trim().slice(0, 200),
    totalCOP: Math.round(datosNuevos.totalCOP),
    descripcion: datosNuevos.descripcion.trim().slice(0, 1000),
    hashArchivo: datosNuevos.hashArchivo ?? null,
    estado: "pendiente",
    revisionIA,
    notaFundacion: null,
    enviadaEn: new Date().toISOString(),
  };
  d.evidencias.push(evidencia);
  if (solicitud.estado === "abierta") solicitud.estado = "con_evidencia";
  await guardar();
  return evidencia;
}

export async function decidirEvidencia(evidenciaId: string, decision: EstadoEvidencia, nota: string): Promise<Evidencia> {
  const d = await almacen();
  requerir(decision === "aprobada" || decision === "rechazada", "La decisión debe ser aprobada o rechazada.");
  const evidencia = d.evidencias.find((e) => e.id === evidenciaId);
  if (!evidencia) throw new PortalError(404, "No existe el comprobante.");
  evidencia.estado = decision;
  evidencia.notaFundacion = nota.trim().slice(0, 300) || null;
  if (decision === "aprobada") buscarSolicitud(d, evidencia.solicitudId).estado = "aprobada";
  await guardar();
  return evidencia;
}
