// Cliente del portal: llama a /api/portal con sesión persistente, avance por correo y archivos.
import type { Evidencia, EstadoEvidencia, NuevaEvidencia, NuevaSolicitud, ProgresoUsuario, Rol, Solicitud, UsuarioCuenta } from "../types/portal.js";

export type Sesion = { rol: Rol; usuario: string; email?: string };

async function llamar<T>(sesion: Sesion | null, ruta: string, metodo = "GET", cuerpo?: unknown, base = "/api/portal"): Promise<T> {
  let r: Response;
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (sesion) {
    headers["x-rol"] = sesion.rol;
    headers["x-usuario"] = sesion.usuario;
    if (sesion.email) headers["x-email"] = sesion.email;
  }
  try {
    r = await fetch(base + ruta, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new Error("No hay conexión con el servidor del portal.");
  }
  const texto = await r.text().catch(() => "");
  let data: { error?: string } | null = null;
  try {
    data = texto ? (JSON.parse(texto) as { error?: string }) : {};
  } catch {
    data = null;
  }
  // Si el servidor no devolvió JSON (p. ej. un timeout o un fallo de la función en Vercel), mostramos el código HTTP real.
  if (data === null) {
    const aviso = r.headers.get("x-vercel-error");
    throw new Error(`El servidor del portal respondió HTTP ${r.status}${aviso ? ` (${aviso})` : ""} sin datos válidos.`);
  }
  if (!r.ok) throw new Error(data.error ?? `Error del servidor del portal (HTTP ${r.status}).`);
  return data as T;
}

function archivoABase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
    reader.readAsDataURL(file);
  });
}

export const portalApi = {
  registrar: (email: string, nombre: string, clave: string) =>
    llamar<UsuarioCuenta>(null, "/register", "POST", { email, nombre, clave }, "/api/auth"),
  ingresar: (email: string, clave: string) =>
    llamar<UsuarioCuenta>(null, "/login", "POST", { email, clave }, "/api/auth"),
  obtenerProgreso: (s: Sesion) => llamar<ProgresoUsuario | null>(s, "/progreso"),
  guardarProgreso: (s: Sesion, datos: Omit<ProgresoUsuario, "email" | "updatedAt">) =>
    llamar<ProgresoUsuario>(s, "/progreso", "PUT", datos),
  subirArchivo: async (s: Sesion, file: File) => {
    const dataBase64 = await archivoABase64(file);
    return llamar<{ url: string; filename: string }>(s, "/archivos", "POST", {
      filename: file.name,
      mimeType: file.type || "application/octet-stream",
      dataBase64,
    });
  },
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
