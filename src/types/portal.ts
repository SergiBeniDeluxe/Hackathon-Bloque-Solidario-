// Tipos del portal (fundación y usuario). No modifica contracts.ts.
export type Rol = "fundacion" | "usuario";
export type HitoId = "M1" | "M2" | "M3";
export type EstadoSolicitud = "pendiente" | "abierta" | "con_evidencia" | "rechazada";
export type EstadoEvidencia = "pendiente" | "aprobada" | "rechazada";

export type RevisionIA = { score: number; verdict: "coherente" | "revisar" | "insuficiente"; reasons: string[] };

export type Solicitud = {
  id: string;
  titulo: string;
  descripcion: string;
  categoria: string;
  hito: HitoId;
  montoCOP: number;
  fechaLimite: string;
  estado: EstadoSolicitud;
  origen: Rol;
  creadaPor: string;
  creadaEn: string;
  revisionIA: RevisionIA | null;
  notaFundacion: string | null;
};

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
  archivoUrl?: string | null;
  estado: EstadoEvidencia;
  revisionIA: RevisionIA;
  notaFundacion: string | null;
  enviadaEn: string;
};

export type NuevaSolicitud = Pick<Solicitud, "titulo" | "descripcion" | "hito" | "montoCOP" | "fechaLimite"> & { categoria?: string };
export type NuevaEvidencia = Pick<Evidencia, "proveedor" | "nit" | "fecha" | "concepto" | "totalCOP" | "descripcion" | "hashArchivo" | "archivoUrl">;

export type UsuarioCuenta = {
  email: string;
  nombre: string;
  rol: Rol;
  createdAt: string;
};

export type ProgresoUsuario = {
  email: string;
  org: unknown;
  campaign: unknown;
  published: boolean;
  escrow: unknown;
  milestones: unknown[];
  receipts: unknown[];
  updatedAt: string;
};
