// Cliente de revisión de IA: usa /api/review y, si no está disponible, la revisión local por reglas.
import type { AIReview, Milestone } from "../types/contracts.js";
import { reviewEvidence } from "./aiAssistant.js";

export async function reviewEvidenceRemote(milestone: Milestone, evidenceText: string): Promise<AIReview> {
  try {
    const r = await fetch("/api/review", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ milestoneTitle: milestone.title, amountCOP: milestone.amountCOP, evidenceText }),
    });
    if (!r.ok) throw new Error("respuesta no válida");
    return (await r.json()) as AIReview;
  } catch {
    return reviewEvidence(milestone, evidenceText);
  }
}
