// IA de la plataforma (idea principal): revisa evidencia por hito y ayuda a formular la campaña.
// Implementación local determinista (fallback mock, según CLAUDE.md). La interfaz no cambia
// cuando se conecte a un modelo real: solo se reemplaza el cuerpo de cada función.
import type { AIReview, Campaign, Milestone } from "../types/contracts.js";

const KEYWORDS: Record<string, string[]> = {
  M1: ["tambor", "compra", "factura", "recibo", "instrumento"],
  M2: ["sonido", "parlante", "equipo", "compra", "factura"],
  M3: ["presentación", "presentacion", "residuo", "kilo", "recolec", "fecha", "foto"],
};

// Revisa el texto de evidencia (sin datos personales) frente al hito.
export function reviewEvidence(milestone: Milestone, evidenceText: string): AIReview {
  const text = evidenceText.toLowerCase();
  const words = KEYWORDS[milestone.id] ?? [];
  const hits = words.filter((w) => text.includes(w));
  const reasons: string[] = [];

  if (text.trim().length < 20) reasons.push("La descripción de la evidencia es muy corta.");
  if (hits.length === 0) reasons.push(`No se encontraron términos esperados para "${milestone.title}".`);
  else reasons.push(`Coincidencias con el hito: ${hits.join(", ")}.`);
  if (/\d{6,}/.test(text)) reasons.push("Atención: la evidencia parece contener números largos (posible dato personal). Revisar antes de publicar.");

  const score = Math.min(100, Math.round((hits.length / Math.max(words.length, 1)) * 100) + (text.length >= 20 ? 20 : 0));
  const verdict: AIReview["verdict"] = score >= 70 ? "coherente" : score >= 40 ? "revisar" : "insuficiente";
  return { score, verdict, reasons };
}

// Sugiere título, descripción y reparto de hitos a partir de una idea en texto libre.
export function draftCampaign(idea: string, goalCOP: number): Partial<Campaign> & { notes: string[] } {
  const clean = idea.trim();
  const title = clean ? clean.split(/[.\n]/)[0].slice(0, 80) : "Campaña de la organización";
  const description = clean || "Describe qué necesita la organización y para qué.";
  const milestones = [
    { id: "M1", title: "Primer entregable (50%)", amountCOP: goalCOP * 0.5, status: "pendiente" as const },
    { id: "M2", title: "Segundo entregable (25%)", amountCOP: goalCOP * 0.25, status: "pendiente" as const },
    { id: "M3", title: "Cierre y evidencia final (25%)", amountCOP: goalCOP * 0.25, status: "pendiente" as const },
  ];
  return {
    title,
    description,
    goalCOP,
    milestones,
    notes: ["Reparto sugerido 50/25/25. Ajusta los entregables a lo que la organización realmente comprará o ejecutará."],
  };
}

const PALABRAS_AMBIENTALES = ["reciclaj", "ambient", "verde", "manglar", "residuo", "árbol", "arbol", "agua", "energ", "compost", "huerta", "biodiversidad", "sostenib"];

// Revisa una propuesta de proyecto que hace un usuario antes de que la fundación la apruebe.
export function revisarPropuesta(titulo: string, descripcion: string, montoCOP: number): AIReview {
  const texto = `${titulo} ${descripcion}`.toLowerCase();
  const hits = PALABRAS_AMBIENTALES.filter((w) => texto.includes(w));
  const reasons: string[] = [];
  if (descripcion.trim().length < 80) reasons.push("La descripción podría ser más detallada: explica el problema, la actividad y los beneficiarios.");
  reasons.push(hits.length ? `Tema ambiental detectado: ${hits.slice(0, 4).join(", ")}.` : "No se detectó un tema ambiental claro. La fundación debe confirmar que encaja con sus proyectos.");
  if (montoCOP > 2000000) reasons.push("El monto es alto para una primera propuesta; conviene dividirlo en hitos.");
  const score = Math.min(100, hits.length * 25 + (descripcion.trim().length >= 80 ? 30 : 10) + (montoCOP <= 2000000 ? 25 : 5) + 10);
  const verdict: AIReview["verdict"] = score >= 70 ? "coherente" : score >= 40 ? "revisar" : "insuficiente";
  return { score, verdict, reasons };
}
