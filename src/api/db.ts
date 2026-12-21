import type { Evidencia, ProgresoUsuario, Rol, Solicitud } from "../types/portal.js";

type NodeProcess = { cwd?: () => string; env?: Record<string, string | undefined> };
const proc = (globalThis as { process?: NodeProcess }).process;
const env = (k: string) => proc?.env?.[k];

async function nodeFs(): Promise<{
  mkdirSync: (p: string, opts: { recursive: boolean }) => void;
  readFileSync: { (p: string, enc: "utf8"): string; (p: string): Uint8Array };
  writeFileSync: (p: string, data: string | Uint8Array, enc?: "utf8") => void;
} | null> {
  try {
    const mod = "node:fs";
    return (await import(/* @vite-ignore */ mod)) as never;
  } catch {
    return null;
  }
}

async function nodePath(): Promise<{ join: (...parts: string[]) => string } | null> {
  try {
    const mod = "node:path";
    return (await import(/* @vite-ignore */ mod)) as never;
  } catch {
    return null;
  }
}

const SEMILLA_SOLICITUDES: Solicitud[] = [
  {
    id: "SOL-0001",
    titulo: "Compra de tambores para el taller",
    descripcion: "Instrumentos para el grupo de la escuela de música.",
    categoria: "Educación ambiental",
    hito: "M1",
    montoCOP: 500000,
    fechaLimite: "2026-12-31",
    estado: "abierta",
    origen: "fundacion",
    creadaPor: "fundacion",
    creadaEn: "2026-12-19T09:00:00.000Z",
    revisionIA: null,
    notaFundacion: null,
  },
  {
    id: "SOL-0002",
    titulo: "Equipo de sonido para las presentaciones",
    descripcion: "Parlantes y micrófono para la presentación de cierre.",
    categoria: "Educación ambiental",
    hito: "M2",
    montoCOP: 250000,
    fechaLimite: "2027-01-15",
    estado: "abierta",
    origen: "fundacion",
    creadaPor: "fundacion",
    creadaEn: "2026-12-19T09:05:00.000Z",
    revisionIA: null,
    notaFundacion: null,
  },
];

export interface UserRecord {
  email: string;
  nombre: string;
  passwordHash: string;
  rol: Rol;
  createdAt: string;
}

interface LocalSnapshot {
  solicitudes: Solicitud[];
  evidencias: Evidencia[];
  contadores: Record<string, number>;
  users?: Record<string, UserRecord>;
  progress?: Record<string, ProgresoUsuario>;
}

let memoria: LocalSnapshot | null = null;

async function dataFile(): Promise<string | null> {
  const path = await nodePath();
  if (!path || !proc?.cwd) return null;
  return path.join(proc.cwd(), "data", "portal.json");
}

async function leerLocal(): Promise<LocalSnapshot> {
  if (memoria) return memoria;
  const fs = await nodeFs();
  const file = await dataFile();
  if (fs && file) {
    try {
      memoria = JSON.parse(fs.readFileSync(file, "utf8")) as LocalSnapshot;
      return memoria;
    } catch {
      // crea semilla abajo
    }
  }
  memoria = {
    solicitudes: JSON.parse(JSON.stringify(SEMILLA_SOLICITUDES)) as Solicitud[],
    evidencias: [],
    contadores: { SOL: 3, EVD: 1 },
  };
  await guardarLocal(memoria);
  return memoria;
}

async function guardarLocal(snap: LocalSnapshot): Promise<void> {
  memoria = snap;
  const fs = await nodeFs();
  const path = await nodePath();
  const file = await dataFile();
  if (!fs || !path || !file || !proc?.cwd) return;
  try {
    fs.mkdirSync(path.join(proc.cwd(), "data"), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(snap, null, 2), "utf8");
  } catch {
    // En entornos serverless de solo lectura sin Supabase, se mantiene en memoria.
  }
}

function supabaseConfig() {
  const url = env("SUPABASE_URL")?.replace(/\/+$/, "");
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  return url && key ? { url, key } : null;
}

async function sbFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const cfg = supabaseConfig()!;
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`Error Supabase (${res.status}): ${text}`);
  }
  return (await res.json()) as T;
}

type SolRow = {
  id: string;
  titulo: string;
  descripcion: string;
  categoria: string;
  hito: Solicitud["hito"];
  monto_cop: number;
  fecha_limite: string;
  estado: Solicitud["estado"];
  origen: Solicitud["origen"];
  creada_por: string;
  creada_en: string;
  revision_ia: Solicitud["revisionIA"];
  nota_fundacion: string | null;
};

type EvdRow = {
  id: string;
  solicitud_id: string;
  usuario: string;
  proveedor: string;
  nit: string;
  fecha: string;
  concepto: string;
  total_cop: number;
  descripcion: string;
  hash_archivo: string | null;
  archivo_url?: string | null;
  estado: Evidencia["estado"];
  revision_ia: Evidencia["revisionIA"];
  nota_fundacion: string | null;
  enviada_en: string;
};

const toSol = (r: SolRow): Solicitud => ({
  id: r.id,
  titulo: r.titulo,
  descripcion: r.descripcion,
  categoria: r.categoria,
  hito: r.hito,
  montoCOP: r.monto_cop,
  fechaLimite: r.fecha_limite,
  estado: r.estado,
  origen: r.origen,
  creadaPor: r.creada_por,
  creadaEn: r.creada_en,
  revisionIA: r.revision_ia ?? null,
  notaFundacion: r.nota_fundacion ?? null,
});

const toSolRow = (s: Solicitud): SolRow => ({
  id: s.id,
  titulo: s.titulo,
  descripcion: s.descripcion,
  categoria: s.categoria,
  hito: s.hito,
  monto_cop: s.montoCOP,
  fecha_limite: s.fechaLimite,
  estado: s.estado,
  origen: s.origen,
  creada_por: s.creadaPor,
  creada_en: s.creadaEn,
  revision_ia: s.revisionIA,
  nota_fundacion: s.notaFundacion,
});

const toEvd = (r: EvdRow): Evidencia => ({
  id: r.id,
  solicitudId: r.solicitud_id,
  usuario: r.usuario,
  proveedor: r.proveedor,
  nit: r.nit ?? "",
  fecha: r.fecha,
  concepto: r.concepto,
  totalCOP: r.total_cop,
  descripcion: r.descripcion,
  hashArchivo: r.hash_archivo ?? null,
  archivoUrl: r.archivo_url ?? null,
  estado: r.estado,
  revisionIA: r.revision_ia,
  notaFundacion: r.nota_fundacion ?? null,
  enviadaEn: r.enviada_en,
});

const toEvdRow = (e: Evidencia): EvdRow => ({
  id: e.id,
  solicitud_id: e.solicitudId,
  usuario: e.usuario,
  proveedor: e.proveedor,
  nit: e.nit,
  fecha: e.fecha,
  concepto: e.concepto,
  total_cop: e.totalCOP,
  descripcion: e.descripcion,
  hash_archivo: e.hashArchivo,
  archivo_url: e.archivoUrl ?? null,
  estado: e.estado,
  revision_ia: e.revisionIA,
  nota_fundacion: e.notaFundacion,
  enviada_en: e.enviadaEn,
});

export const db = {
  usandoSupabase: () => Boolean(supabaseConfig()),

  async listarSolicitudes(): Promise<Solicitud[]> {
    if (supabaseConfig()) {
      const rows = await sbFetch<SolRow[]>("solicitudes?select=*&order=creada_en.asc");
      return rows.map(toSol);
    }
    return [...(await leerLocal()).solicitudes];
  },

  async obtenerSolicitud(id: string): Promise<Solicitud | null> {
    if (supabaseConfig()) {
      const rows = await sbFetch<SolRow[]>(`solicitudes?id=eq.${encodeURIComponent(id)}&select=*`);
      return rows[0] ? toSol(rows[0]) : null;
    }
    return (await leerLocal()).solicitudes.find((s) => s.id === id) ?? null;
  },

  async siguienteId(prefijo: "SOL" | "EVD"): Promise<string> {
    if (supabaseConfig()) {
      const tabla = prefijo === "SOL" ? "solicitudes" : "evidencias";
      const rows = await sbFetch<{ id: string }[]>(`${tabla}?select=id`);
      const max = rows.reduce((acc, r) => {
        const n = Number(r.id.split("-")[1] ?? 0);
        return Number.isFinite(n) && n > acc ? n : acc;
      }, 0);
      return `${prefijo}-${String(max + 1).padStart(4, "0")}`;
    }
    const snap = await leerLocal();
    const n = snap.contadores[prefijo] ?? 1;
    snap.contadores[prefijo] = n + 1;
    await guardarLocal(snap);
    return `${prefijo}-${String(n).padStart(4, "0")}`;
  },

  async insertarSolicitud(s: Solicitud): Promise<Solicitud> {
    if (supabaseConfig()) {
      const [row] = await sbFetch<SolRow[]>("solicitudes", { method: "POST", body: JSON.stringify(toSolRow(s)) });
      return toSol(row);
    }
    const snap = await leerLocal();
    snap.solicitudes.push(s);
    await guardarLocal(snap);
    return s;
  },

  async actualizarSolicitud(id: string, patch: Partial<Pick<Solicitud, "estado" | "notaFundacion">>): Promise<Solicitud | null> {
    if (supabaseConfig()) {
      const body: Record<string, unknown> = {};
      if (patch.estado !== undefined) body.estado = patch.estado;
      if (patch.notaFundacion !== undefined) body.nota_fundacion = patch.notaFundacion;
      const rows = await sbFetch<SolRow[]>(`solicitudes?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      return rows[0] ? toSol(rows[0]) : null;
    }
    const snap = await leerLocal();
    const s = snap.solicitudes.find((x) => x.id === id);
    if (!s) return null;
    if (patch.estado !== undefined) s.estado = patch.estado;
    if (patch.notaFundacion !== undefined) s.notaFundacion = patch.notaFundacion;
    await guardarLocal(snap);
    return s;
  },

  async listarEvidencias(solicitudId: string): Promise<Evidencia[]> {
    if (supabaseConfig()) {
      const rows = await sbFetch<EvdRow[]>(`evidencias?solicitud_id=eq.${encodeURIComponent(solicitudId)}&select=*&order=enviada_en.asc`);
      return rows.map(toEvd);
    }
    return (await leerLocal()).evidencias.filter((e) => e.solicitudId === solicitudId);
  },

  async insertarEvidencia(e: Evidencia): Promise<Evidencia> {
    if (supabaseConfig()) {
      const [row] = await sbFetch<EvdRow[]>("evidencias", { method: "POST", body: JSON.stringify(toEvdRow(e)) });
      return toEvd(row);
    }
    const snap = await leerLocal();
    snap.evidencias.push(e);
    await guardarLocal(snap);
    return e;
  },

  async actualizarEvidencia(id: string, patch: Partial<Pick<Evidencia, "estado" | "notaFundacion">>): Promise<Evidencia | null> {
    if (supabaseConfig()) {
      const body: Record<string, unknown> = {};
      if (patch.estado !== undefined) body.estado = patch.estado;
      if (patch.notaFundacion !== undefined) body.nota_fundacion = patch.notaFundacion;
      const rows = await sbFetch<EvdRow[]>(`evidencias?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      return rows[0] ? toEvd(rows[0]) : null;
    }
    const snap = await leerLocal();
    const ev = snap.evidencias.find((x) => x.id === id);
    if (!ev) return null;
    if (patch.estado !== undefined) ev.estado = patch.estado;
    if (patch.notaFundacion !== undefined) ev.notaFundacion = patch.notaFundacion;
    await guardarLocal(snap);
    return ev;
  },

  async buscarUsuario(email: string): Promise<UserRecord | null> {
    const key = email.trim().toLowerCase();
    if (supabaseConfig()) {
      const rows = await sbFetch<{ email: string; nombre: string; password_hash: string; rol: Rol; created_at: string }[]>(
        `users?email=eq.${encodeURIComponent(key)}&select=*`
      );
      if (!rows[0]) return null;
      return {
        email: rows[0].email,
        nombre: rows[0].nombre,
        passwordHash: rows[0].password_hash,
        rol: rows[0].rol,
        createdAt: rows[0].created_at,
      };
    }
    const snap = await leerLocal();
    return snap.users?.[key] ?? null;
  },

  async crearUsuario(user: UserRecord): Promise<UserRecord> {
    const key = user.email.trim().toLowerCase();
    const record: UserRecord = { ...user, email: key };
    if (supabaseConfig()) {
      await sbFetch("users", {
        method: "POST",
        body: JSON.stringify({
          email: record.email,
          nombre: record.nombre,
          password_hash: record.passwordHash,
          rol: record.rol,
          created_at: record.createdAt,
        }),
      });
      return record;
    }
    const snap = await leerLocal();
    snap.users = snap.users ?? {};
    snap.users[key] = record;
    await guardarLocal(snap);
    return record;
  },

  async obtenerProgreso(email: string): Promise<ProgresoUsuario | null> {
    const key = email.trim().toLowerCase();
    if (supabaseConfig()) {
      const rows = await sbFetch<{
        email: string; org_json: unknown; campaign_json: unknown; published: boolean;
        escrow_json: unknown; milestones_json: unknown[]; receipts_json: unknown[]; updated_at: string;
      }[]>(`user_progress?email=eq.${encodeURIComponent(key)}&select=*`);
      if (!rows[0]) return null;
      const r = rows[0];
      return {
        email: r.email,
        org: r.org_json,
        campaign: r.campaign_json,
        published: r.published,
        escrow: r.escrow_json,
        milestones: r.milestones_json ?? [],
        receipts: r.receipts_json ?? [],
        updatedAt: r.updated_at,
      };
    }
    const snap = await leerLocal();
    return snap.progress?.[key] ?? null;
  },

  async guardarProgreso(progreso: ProgresoUsuario): Promise<ProgresoUsuario> {
    const key = progreso.email.trim().toLowerCase();
    const record: ProgresoUsuario = { ...progreso, email: key, updatedAt: new Date().toISOString() };
    if (supabaseConfig()) {
      await sbFetch("user_progress", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({
          email: record.email,
          org_json: record.org,
          campaign_json: record.campaign,
          published: record.published,
          escrow_json: record.escrow,
          milestones_json: record.milestones,
          receipts_json: record.receipts,
          updated_at: record.updatedAt,
        }),
      });
      return record;
    }
    const snap = await leerLocal();
    snap.progress = snap.progress ?? {};
    snap.progress[key] = record;
    await guardarLocal(snap);
    return record;
  },

  async guardarArchivo(ownerEmail: string, filename: string, mimeType: string, bytes: Uint8Array): Promise<{ url: string; filename: string }> {
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "archivo";
    const id = `MED-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const storedName = `${id}-${safeName}`;
    const cfg = supabaseConfig();

    if (cfg) {
      const uploadRes = await fetch(`${cfg.url}/storage/v1/object/archivos/${encodeURIComponent(storedName)}`, {
        method: "POST",
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          "Content-Type": mimeType || "application/octet-stream",
          "x-upsert": "true",
        },
        body: bytes as unknown as BodyInit,
      });
      if (uploadRes.ok) {
        const publicUrl = `${cfg.url}/storage/v1/object/public/archivos/${encodeURIComponent(storedName)}`;
        await sbFetch("media_files", {
          method: "POST",
          body: JSON.stringify({ id, owner_email: ownerEmail, filename: safeName, mime_type: mimeType, url: publicUrl }),
        }).catch(() => undefined);
        return { url: publicUrl, filename: safeName };
      }
    }

    const fs = await nodeFs();
    const path = await nodePath();
    if (fs && path && proc?.cwd) {
      try {
        const uploadsDir = path.join(proc.cwd(), "data", "uploads");
        fs.mkdirSync(uploadsDir, { recursive: true });
        fs.writeFileSync(path.join(uploadsDir, storedName), bytes);
        return { url: `/api/portal/archivos/${encodeURIComponent(storedName)}`, filename: safeName };
      } catch {
        // fallback a data URL en entornos de solo lectura
      }
    }

    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const b64 = typeof btoa === "function" ? btoa(binary) : "";
    return { url: `data:${mimeType || "application/octet-stream"};base64,${b64}`, filename: safeName };
  },

  async leerArchivoLocal(storedName: string): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
    const clean = storedName.replace(/[^a-zA-Z0-9._-]/g, "");
    const fs = await nodeFs();
    const path = await nodePath();
    if (!fs || !path || !proc?.cwd || !clean) return null;
    try {
      const bytes = fs.readFileSync(path.join(proc.cwd(), "data", "uploads", clean));
      const ext = clean.split(".").pop()?.toLowerCase() ?? "";
      const mimeMap: Record<string, string> = {
        png: "image/png",
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        webp: "image/webp",
        gif: "image/gif",
        pdf: "application/pdf",
        xml: "application/xml",
      };
      return { bytes, mimeType: mimeMap[ext] ?? "application/octet-stream" };
    } catch {
      return null;
    }
  },
};
