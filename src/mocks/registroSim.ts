// Registro público simulado de eventos. Cada acción importante genera una "huella" (hash) que
// en producción quedaría registrada en Stellar Testnet. No contiene datos personales.
import type { Campaign, DonationReceipt, EscrowState, Milestone, Organization } from "../types/contracts";

export type EventoTipo = "sello" | "campana" | "donacion" | "evidencia" | "liberacion";
export interface EventoRegistro { id: string; tipo: EventoTipo; titulo: string; detalle: string; huella: string; simulado: boolean }

// Huella determinista a partir de un texto (para que no cambie al recargar).
export function huella(texto: string): string {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function construirRegistro(params: {
  org: Organization; campaign: Campaign | null; publicada: boolean;
  escrow: EscrowState; receipts: DonationReceipt[]; milestones: Milestone[];
}): EventoRegistro[] {
  const { org, campaign, publicada, receipts, milestones } = params;
  const eventos: EventoRegistro[] = [];

  if (org.sello.issued) {
    eventos.push({
      id: "sello", tipo: "sello", titulo: "Sello Renova otorgado",
      detalle: `Identificador anónimo ${org.sello.credentialId ?? ""}`,
      huella: huella(org.sello.credentialId ?? "sello"),
      simulado: !org.sello.txHash || org.sello.txHash === "simulado",
    });
  }
  if (campaign && publicada) {
    eventos.push({ id: "campana", tipo: "campana", titulo: "Campaña publicada", detalle: campaign.title, huella: huella(campaign.id), simulado: true });
  }
  receipts.forEach((r) => {
    eventos.push({ id: r.receiptId, tipo: "donacion", titulo: "Donación protegida en escrow", detalle: `$${r.amountCOP.toLocaleString("es-CO")} COP`, huella: r.txHash.slice(0, 8), simulado: true });
  });
  milestones.forEach((m) => {
    if (m.evidenceHash) {
      eventos.push({ id: m.id + "-ev", tipo: "evidencia", titulo: `Evidencia registrada · ${m.title}`, detalle: "Solo se guarda el hash, no el archivo", huella: m.evidenceHash.slice(-8), simulado: true });
    }
    if (m.status === "liberado") {
      eventos.push({ id: m.id + "-lib", tipo: "liberacion", titulo: `Fondos liberados · ${m.title}`, detalle: `$${m.amountCOP.toLocaleString("es-CO")} COP`, huella: huella(m.id + "lib"), simulado: true });
    }
  });
  return eventos;
}
