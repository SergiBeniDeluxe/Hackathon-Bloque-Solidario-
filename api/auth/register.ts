// Registro de cuentas (POST /api/auth/register). Ruta fija, sin el enrutamiento dinámico de /api/portal/*.
import { portalHandler } from "../../src/api/portalRoutes.js";

export default async function handler(req: any, res: any) {
  try {
    req.url = "/auth/register";
    return await portalHandler(req, res);
  } catch (e) {
    res.statusCode = 500;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ error: "Error interno del portal: " + String((e as Error)?.message ?? e) }));
  }
}
