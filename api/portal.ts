// Función serverless fija de Vercel para /api/portal/* (via rewrite en vercel.json).
import { portalHandler } from "../src/api/portalRoutes.js";

function resolverSubruta(rawUrl: string | undefined, queryRuta: unknown): string {
  const url = new URL(rawUrl ?? "/", "http://local");
  const desdeQuery = Array.isArray(queryRuta)
    ? queryRuta.join("/")
    : typeof queryRuta === "string"
      ? queryRuta
      : url.searchParams.get("ruta") ?? "";

  if (desdeQuery) {
    url.searchParams.delete("ruta");
    const resto = url.searchParams.toString();
    const limpia = "/" + desdeQuery.replace(/^\/+/, "");
    return resto ? `${limpia}?${resto}` : limpia;
  }

  return (rawUrl ?? "/").replace(/^\/api\/portal/, "") || "/";
}

export default async function handler(req: any, res: any) {
  try {
    req.url = resolverSubruta(req.url, req.query?.ruta);
    return await portalHandler(req, res);
  } catch (e) {
    res.statusCode = 500;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ error: "Error interno del portal: " + String((e as Error)?.message ?? e) }));
  }
}
