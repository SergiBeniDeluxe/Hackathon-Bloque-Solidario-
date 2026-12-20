// Cliente del portal: llama a /api/portal con el rol elegido en la pantalla.
import type { Evidencia, EstadoEvidencia, NuevaEvidencia, NuevaSolicitud, Rol, Solicitud } from "../types/portal";

export type Sesion = { rol: Rol; usuario: string };

async function llamar<T>(sesion: Sesion, ruta: string, metodo = "GET", cuerpo?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch("/api/portal" + ruta, {
      method: metodo,
      headers: { "content-type": "application/json", "x-rol": sesion.rol, "x-usuario": sesion.usuario },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new Error("No hay conexión con el servidor del portal.");
  }
  const data = (await r.json().catch(() => ({}))) as { error?: string };
  if (!r.ok) throw new Error(data.error ?? "Error del servidor del portal.");
  return data as T;
}

export const portalApi = {
  listarSolicitudes: (s: Sesion) => llamar<Solicitud[]>(s, "/solicitudes"),
  crearSolicitud: (s: Sesion, datos: NuevaSolicitud) => llamar<Solicitud>(s, "/solicitudes", "POST", datos),
  aprobarSolicitud: (s: Sesion, id: string) => llamar<Solicitud>(s, `/solicitudes/${id}/aprobar`, "POST", {}),
  rechazarSolicitud: (s: Sesion, id: string, nota: string) => llamar<Solicitud>(s, `/solicitudes/${id}/rechazar`, "POST", { nota }),
  listarEvidencias: (s: Sesion, solicitudId: string) => llamar<Evidencia[]>(s, `/solicitudes/${solicitudId}/evidencias`),
  enviarEvidencia: (s: Sesion, solicitudId: string, datos: NuevaEvidencia) =>
    llamar<Evidencia>(s, `/solicitudes/${solicitudId}/evidencias`, "POST", datos),
  decidir: (s: Sesion, evidenciaId: string, decision: EstadoEvidencia, nota: string) =>
    llamar<Evidencia>(s, `/evidencias/${evidenciaId}/decision`, "POST", { decision, nota }),
};
