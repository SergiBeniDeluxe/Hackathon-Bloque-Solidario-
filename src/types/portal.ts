// Tipos del portal de solicitudes (roles: fundación y usuario). No modifica contracts.ts.
export type Rol = "fundacion" | "usuario";
export type HitoId = "M1" | "M2" | "M3";
export type EstadoSolicitud = "abierta" | "con_evidencia" | "aprobada";
export type EstadoEvidencia = "pendiente" | "aprobada" | "rechazada";

export type Solicitud = {
  id: string;
  titulo: string;
  descripcion: string;
  hito: HitoId;
  montoCOP: number;
  fechaLimite: string;
  estado: EstadoSolicitud;
  creadaEn: string;
};

export type RevisionIA = { score: number; verdict: "coherente" | "revisar" | "insuficiente"; reasons: string[] };

export type Evidencia = {
  id: string;
  solicitudId: string;
  usuario: string;
  proveedor: string;
  nit: string;
  fecha: string;
  concepto: string;
  totalCOP: number;
  descripcion: string;
  hashArchivo: string | null;
  estado: EstadoEvidencia;
  revisionIA: RevisionIA;
  notaFundacion: string | null;
  enviadaEn: string;
};

export type NuevaSolicitud = Pick<Solicitud, "titulo" | "descripcion" | "hito" | "montoCOP" | "fechaLimite">;
export type NuevaEvidencia = Pick<Evidencia, "proveedor" | "nit" | "fecha" | "concepto" | "totalCOP" | "descripcion" | "hashArchivo">;
