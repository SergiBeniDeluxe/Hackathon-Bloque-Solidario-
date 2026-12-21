// Función serverless de Vercel para /api/review (revisión de evidencia con Claude).
import { reviewHandler } from "../src/api/reviewHandler.js";

export default async function handler(req: any, res: any) {
  return reviewHandler(req, res);
}
