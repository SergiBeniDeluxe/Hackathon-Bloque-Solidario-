// Rutas del portal (/api/portal/*). Roles simulados con cabeceras x-rol y x-usuario.
// Demo sin contraseña: no es autenticación real.
import type { EstadoEvidencia, NuevaEvidencia, NuevaSolicitud, ProgresoUsuario } from "../types/portal.js";
import { db } from "./db.js";
import {
  PortalError, aprobarSolicitud, crearSolicitud, decidirEvidencia, enviarEvidencia,
  guardarProgresoUsuario, ingresarUsuario, listarEvidencias, listarSolicitudes,
  obtenerProgresoUsuario, rechazarSolicitud, registrarUsuario, subirArchivoUsuario,
} from "./portalStore.js";

type Req = {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  on: (ev: string, cb: (chunk?: unknown) => void) => void;
};
type Res = { statusCode: number; setHeader: (k: string, v: string) => void; end: (body?: string | Uint8Array) => void };

function send(res: Res, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(payload));
}

function leerCuerpo(req: Req, maxBytes = 200_000): Promise<unknown> {
  // En Vercel el cuerpo ya viene leído y parseado en req.body; esperar 'end' en ese caso nunca termina.
  const previo = (req as { body?: unknown }).body;
  if (previo !== undefined) {
    if (typeof previo === "string") {
      try {
        return Promise.resolve(previo ? JSON.parse(previo) : {});
      } catch {
        return Promise.reject(new PortalError(400, "JSON inválido"));
      }
    }
    if (previo && typeof previo === "object" && !(previo instanceof Uint8Array)) return Promise.resolve(previo);
    if (previo === null) return Promise.resolve({});
  }
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += String(c);
      if (data.length > maxBytes) reject(new PortalError(413, "Cuerpo demasiado grande"));
    });
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new PortalError(400, "JSON inválido"));
      }
    });
    req.on("error", () => reject(new PortalError(400, "Error leyendo la solicitud")));
  });
}

const cabecera = (req: Req, nombre: string) => {
  const v = req.headers[nombre];
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
};

function soloSi(condicion: boolean, mensaje: string) {
  if (!condicion) throw new PortalError(403, mensaje);
}

export async function portalHandler(req: Req, res: Res) {
  try {
    const url = new URL(req.url ?? "/", "http://local");
    const partes = url.pathname.split("/").filter(Boolean);
    const rol = cabecera(req, "x-rol");
    const usuario = (cabecera(req, "x-usuario") || "usuario-demo").slice(0, 60);
    const emailHeader = cabecera(req, "x-email").trim().toLowerCase();
    const metodo = req.method ?? "GET";
    const esFundacion = rol === "fundacion";
    const esUsuario = rol === "usuario";
    const raiz = partes[0];
    const id = partes[1];
    const subruta = partes[2];

    if (raiz === "auth" && id === "register" && metodo === "POST") {
      const cuerpo = (await leerCuerpo(req)) as { email?: string; nombre?: string; clave?: string };
      return send(res, 201, await registrarUsuario(String(cuerpo.email ?? ""), String(cuerpo.nombre ?? ""), String(cuerpo.clave ?? "")));
    }
    if (raiz === "auth" && id === "login" && metodo === "POST") {
      const cuerpo = (await leerCuerpo(req)) as { email?: string; clave?: string };
      return send(res, 200, await ingresarUsuario(String(cuerpo.email ?? ""), String(cuerpo.clave ?? "")));
    }
    if (raiz === "progreso" && partes.length === 1) {
      if (!emailHeader) throw new PortalError(401, "Inicia sesión para consultar tu avance.");
      if (metodo === "GET") return send(res, 200, await obtenerProgresoUsuario(emailHeader));
      if (metodo === "PUT") {
        const cuerpo = (await leerCuerpo(req, 500_000)) as Omit<ProgresoUsuario, "email" | "updatedAt">;
        return send(res, 200, await guardarProgresoUsuario({ ...cuerpo, email: emailHeader, updatedAt: new Date().toISOString() }));
      }
    }
    if (raiz === "archivos" && partes.length === 1 && metodo === "POST") {
      if (!emailHeader && !rol) throw new PortalError(401, "Inicia sesión para subir archivos.");
      const cuerpo = (await leerCuerpo(req, 6_000_000)) as { filename?: string; mimeType?: string; dataBase64?: string };
      return send(res, 201, await subirArchivoUsuario(emailHeader || usuario, String(cuerpo.filename ?? ""), String(cuerpo.mimeType ?? ""), String(cuerpo.dataBase64 ?? "")));
    }
    if (raiz === "archivos" && partes.length === 2 && metodo === "GET") {
      const archivo = await db.leerArchivoLocal(decodeURIComponent(id));
      if (!archivo) throw new PortalError(404, "Archivo no encontrado.");
      res.statusCode = 200;
      res.setHeader("content-type", archivo.mimeType);
      res.end(archivo.bytes);
      return;
    }

    if (raiz === "solicitudes" && partes.length === 1) {
      if (metodo === "GET") return send(res, 200, await listarSolicitudes(rol, usuario));
      if (metodo === "POST") {
        if (!rol) throw new PortalError(401, "Ingresa con un rol para crear solicitudes.");
        return send(res, 201, await crearSolicitud(rol, usuario, (await leerCuerpo(req)) as NuevaSolicitud));
      }
    }
    if (raiz === "solicitudes" && partes.length === 3) {
      if (subruta === "aprobar" && metodo === "POST") {
        soloSi(esFundacion, "Solo la fundación aprueba proyectos.");
        return send(res, 200, await aprobarSolicitud(id));
      }
      if (subruta === "rechazar" && metodo === "POST") {
        soloSi(esFundacion, "Solo la fundación rechaza proyectos.");
        const cuerpo = (await leerCuerpo(req)) as { nota?: string };
        return send(res, 200, await rechazarSolicitud(id, String(cuerpo.nota ?? "")));
      }
      if (subruta === "evidencias" && metodo === "GET") {
        if (!rol) throw new PortalError(401, "Ingresa con un rol para ver los comprobantes.");
        return send(res, 200, await listarEvidencias(id, rol, usuario));
      }
      if (subruta === "evidencias" && metodo === "POST") {
        soloSi(esUsuario, "Solo el usuario envía comprobantes.");
        return send(res, 201, await enviarEvidencia(id, usuario, (await leerCuerpo(req)) as NuevaEvidencia));
      }
    }
    if (raiz === "evidencias" && partes.length === 3 && subruta === "decision" && metodo === "POST") {
      soloSi(esFundacion, "Solo la fundación decide sobre los comprobantes.");
      const cuerpo = (await leerCuerpo(req)) as { decision?: EstadoEvidencia; nota?: string };
      return send(res, 200, await decidirEvidencia(id, cuerpo.decision as EstadoEvidencia, String(cuerpo.nota ?? "")));
    }
    return send(res, 404, { error: "Ruta no encontrada" });
  } catch (e) {
    if (e instanceof PortalError) return send(res, e.status, { error: e.message });
    return send(res, 500, { error: "Error interno del servidor: " + String((e as Error)?.message ?? e) });
  }
}
