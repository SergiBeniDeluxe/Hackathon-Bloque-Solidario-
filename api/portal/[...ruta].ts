// Función serverless de Vercel para /api/portal/*. Reutiliza el mismo manejador que el servidor de desarrollo.
import { portalHandler } from "../../src/api/portalRoutes";

export default async function handler(req: any, res: any) {
  req.url = (req.url ?? "/").replace(/^\/api\/portal/, "") || "/";
  return portalHandler(req, res);
}
