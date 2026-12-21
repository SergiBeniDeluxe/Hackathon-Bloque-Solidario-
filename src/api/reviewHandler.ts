// Endpoint POST /api/review: revisión de evidencia con Claude. La clave vive solo en el servidor.
// En desarrollo se monta como middleware de Vite. En producción debe montarse en un servidor propio.
import type { AIReview } from "../types/contracts.js";
import { detectPII } from "../services/evidence.js";

type Req = { method?: string; on: (ev: string, cb: (chunk?: unknown) => void) => void };
type Res = { statusCode: number; setHeader: (k: string, v: string) => void; end: (body?: string) => void };

const MODEL = "claude-haiku-5-5";

function getKey(): string | undefined {
  return (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env?.ANTHROPIC_API_KEY;
}

function readBody(req: Req): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => { data += String(c); if (data.length > 20_000) reject(new Error("Cuerpo demasiado grande")); });
    req.on("end", () => resolve(data));
    req.on("error", () => reject(new Error("Error leyendo la solicitud")));
  });
}

function send(res: Res, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(payload));
}

function buildPrompt(title: string, amountCOP: number, evidenceText: string): string {
  return [
    "Eres un revisor de evidencia para donaciones comunitarias en Colombia.",
    `Hito: "${title}" por $${amountCOP} COP.`,
    `Evidencia (texto de la organización, sin datos personales): """${evidenceText}"""`,
    "Evalúa si la evidencia corresponde al hito. Responde SOLO con JSON de la forma:",
    '{"score": <0-100>, "verdict": "coherente" | "revisar" | "insuficiente", "reasons": ["...", "..."]}',
  ].join("\n");
}

export async function reviewHandler(req: Req, res: Res) {
  if (req.method !== "POST") return send(res, 405, { error: "Método no permitido" });
  const key = getKey();
  if (!key) return send(res, 503, { error: "Revisión de IA no configurada" });

  let body: { milestoneTitle?: string; amountCOP?: number; evidenceText?: string };
  try {
    body = JSON.parse(await readBody(req));
  } catch {
    return send(res, 400, { error: "JSON inválido" });
  }
  const evidenceText = String(body.evidenceText ?? "");
  const title = String(body.milestoneTitle ?? "");
  if (!evidenceText.trim()) return send(res, 400, { error: "Falta la evidencia" });
  if (detectPII(evidenceText).length) return send(res, 422, { error: "La evidencia contiene datos personales" });

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 400,
        messages: [{ role: "user", content: buildPrompt(title, Number(body.amountCOP ?? 0), evidenceText) }],
      }),
    });
    if (!r.ok) return send(res, 502, { error: "El modelo no respondió" });
    const data = (await r.json()) as { content?: { type: string; text?: string }[] };
    const text = data.content?.find((b) => b.type === "text")?.text ?? "";
    const parsed = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as AIReview;
    const verdicts = ["coherente", "revisar", "insuficiente"];
    if (typeof parsed.score !== "number" || !verdicts.includes(parsed.verdict) || !Array.isArray(parsed.reasons)) {
      return send(res, 502, { error: "Respuesta del modelo inválida" });
    }
    return send(res, 200, { score: Math.max(0, Math.min(100, Math.round(parsed.score))), verdict: parsed.verdict, reasons: parsed.reasons.slice(0, 5).map(String) });
  } catch {
    return send(res, 502, { error: "No se pudo contactar el modelo" });
  }
}

// Revisión reutilizable por el portal. Devuelve null si no hay clave o si el modelo falla,
// para que el llamador use la revisión local por reglas.
export async function revisarEvidenciaIA(milestoneTitle: string, amountCOP: number, evidenceText: string): Promise<AIReview | null> {
  const key = getKey();
  if (!key || !evidenceText.trim()) return null;
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 400,
        messages: [{ role: "user", content: buildPrompt(milestoneTitle, amountCOP, evidenceText) }],
      }),
    });
    if (!r.ok) return null;
    const data = (await r.json()) as { content?: { type: string; text?: string }[] };
    const text = data.content?.find((b) => b.type === "text")?.text ?? "";
    const parsed = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as AIReview;
    const verdicts = ["coherente", "revisar", "insuficiente"];
    if (typeof parsed.score !== "number" || !verdicts.includes(parsed.verdict) || !Array.isArray(parsed.reasons)) return null;
    return { score: Math.max(0, Math.min(100, Math.round(parsed.score))), verdict: parsed.verdict, reasons: parsed.reasons.slice(0, 5).map(String) };
  } catch {
    return null;
  }
}
