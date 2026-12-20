// Rutas del portal (/api/portal/*). Roles simulados con cabeceras x-rol y x-usuario.
// Demo sin contraseña: no es autenticación real.
import type { EstadoEvidencia, NuevaEvidencia, NuevaSolicitud } from "../types/portal";
import {
  PortalError, aprobarSolicitud, crearSolicitud, decidirEvidencia, enviarEvidencia,
  listarEvidencias, listarSolicitudes, rechazarSolicitud,
} from "./portalStore";

type Req = {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  on: (ev: string, cb: (chunk?: unknown) => void) => void;
};
type Res = { statusCode: number; setHeader: (k: string, v: string) => void; end: (body?: string) => void };

function send(res: Res, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(payload));
}

function leerCuerpo(req: Req): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += String(c);
      if (data.length > 50_000) reject(new PortalError(413, "Cuerpo demasiado grande"));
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
    const metodo = req.method ?? "GET";
    const esFundacion = rol === "fundacion";
    const esUsuario = rol === "usuario";
    const raiz = partes[0];
    const id = partes[1];
    const subruta = partes[2];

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
