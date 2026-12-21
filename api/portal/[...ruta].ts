// Función serverless de Vercel para /api/portal/*. Reutiliza el mismo manejador que el servidor de desarrollo.
import { portalHandler } from "../../src/api/portalRoutes.js";

export default async function handler(req: any, res: any) {
  try {
    req.url = (req.url ?? "/").replace(/^\/api\/portal/, "") || "/";
    return await portalHandler(req, res);
  } catch (e) {
    res.statusCode = 500;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ error: "Error interno del portal: " + String((e as Error)?.message ?? e) }));
  }
}
