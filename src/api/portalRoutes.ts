// Rutas del portal (/api/portal/*). Roles simulados con cabeceras x-rol y x-usuario.
// Demo sin contraseña: no es autenticación real; en producción irá con sesión firmada.
import type { EstadoEvidencia, NuevaEvidencia, NuevaSolicitud } from "../types/portal";
import { PortalError, crearSolicitud, decidirEvidencia, enviarEvidencia, listarEvidencias, listarSolicitudes } from "./portalStore";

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

export async function portalHandler(req: Req, res: Res) {
  try {
    const url = new URL(req.url ?? "/", "http://local");
    const partes = url.pathname.split("/").filter(Boolean);
    const rol = cabecera(req, "x-rol");
    const usuario = (cabecera(req, "x-usuario") || "usuario-demo").slice(0, 60);
    const metodo = req.method ?? "GET";
    const esFundacion = rol === "fundacion";
    const esUsuario = rol === "usuario";

    if (partes[0] === "solicitudes" && partes.length === 1 && metodo === "GET") {
      return send(res, 200, await listarSolicitudes());
    }
    if (partes[0] === "solicitudes" && partes.length === 1 && metodo === "POST") {
      if (!esFundacion) throw new PortalError(403, "Solo la fundación crea solicitudes.");
      return send(res, 201, await crearSolicitud((await leerCuerpo(req)) as NuevaSolicitud));
    }
    if (partes[0] === "solicitudes" && partes[2] === "evidencias" && partes.length === 3 && metodo === "GET") {
      if (!rol) throw new PortalError(401, "Elige un rol para ver los comprobantes.");
      return send(res, 200, await listarEvidencias(partes[1], rol, usuario));
    }
    if (partes[0] === "solicitudes" && partes[2] === "evidencias" && partes.length === 3 && metodo === "POST") {
      if (!esUsuario) throw new PortalError(403, "Solo el usuario envía comprobantes.");
      return send(res, 201, await enviarEvidencia(partes[1], usuario, (await leerCuerpo(req)) as NuevaEvidencia));
    }
    if (partes[0] === "evidencias" && partes[2] === "decision" && partes.length === 3 && metodo === "POST") {
      if (!esFundacion) throw new PortalError(403, "Solo la fundación decide sobre los comprobantes.");
      const cuerpo = (await leerCuerpo(req)) as { decision?: EstadoEvidencia; nota?: string };
      return send(res, 200, await decidirEvidencia(partes[1], cuerpo.decision as EstadoEvidencia, String(cuerpo.nota ?? "")));
    }
    return send(res, 404, { error: "Ruta no encontrada" });
  } catch (e) {
    if (e instanceof PortalError) return send(res, e.status, { error: e.message });
    return send(res, 500, { error: "Error interno del servidor" });
  }
}
