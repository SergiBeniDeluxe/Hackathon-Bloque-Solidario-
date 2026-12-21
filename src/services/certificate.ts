import type { DonationReceipt } from "../types/contracts.js";

// Certificado de donación off-chain. No guarda nombre ni cédula del donante.
export function issueReceipt(campaignId: string, amountCOP: number, txHash: string): DonationReceipt {
  return {
    receiptId: `REC-${Date.now().toString(36).toUpperCase()}`,
    campaignId,
    amountCOP,
    txHash,
    issuedBy: "Reciclando Sonrisas",
  };
}
