// Función serverless de Vercel para /api/escrow/:accion (crear, fondear, enviar).
// Reenvía a Trustless Work sin exponer la clave al navegador.
import { crearEscrow, fondearEscrow, enviarFirmada } from "../src/api/trustlessWork.js";

const acciones: Record<string, (cuerpo: any) => Promise<any>> = {
  crear: crearEscrow,
  fondear: fondearEscrow,
  enviar: (cuerpo) => enviarFirmada(cuerpo.signedXdr),
};

export default async function handler(req: any, res: any) {
  res.setHeader("content-type", "application/json");
  const accion = String(req.url ?? "").split("?")[0].split("/").pop() ?? "";
  const fn = acciones[accion];
  if (req.method !== "POST" || !fn) {
    res.statusCode = 404;
    return res.end(JSON.stringify({ error: "Acción no válida" }));
  }
  try {
    const cuerpo = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
    res.statusCode = 200;
    res.end(JSON.stringify(await fn(cuerpo)));
  } catch (e) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: String((e as Error).message) }));
  }
}
