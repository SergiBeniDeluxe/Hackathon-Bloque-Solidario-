// Contrato de datos compartido. Sin PII: solo IDs anónimos, montos, estados y hashes.
export type MilestoneStatus = "pendiente" | "evidencia_enviada" | "aprobado" | "liberado";

export interface Milestone {
  id: string;
  title: string;
  amountCOP: number;
  status: MilestoneStatus;
  evidenceHash?: string;
  aiReview?: AIReview;
}

export interface AIReview {
  score: number; // 0-100
  verdict: "coherente" | "revisar" | "insuficiente";
  reasons: string[];
}

export interface SelloRenova {
  issued: boolean;
  credentialId?: string; // ID anónimo
  txHash?: string;
}

export interface Organization {
  id: string; // ID anónimo
  alias: string; // nombre público del grupo, sin datos personales
  sello: SelloRenova;
  modulesDone: { portafolio: boolean; formulacion: boolean; tableroFinanciero: boolean };
  moduleEvidence?: { portafolio: string; formulacion: string; tableroFinanciero: string };
}

export interface Campaign {
  id: string;
  orgId: string;
  title: string;
  description: string;
  goalCOP: number;
  deliverables: string[];
  milestones: Milestone[];
}

export interface EscrowState {
  escrowId: string; // ID de contrato en Testnet
  fundedCOP: number;
  releasedCOP: number;
  txHashes: string[];
}

export interface DonationReceipt {
  receiptId: string;
  campaignId: string;
  amountCOP: number;
  txHash: string;
  issuedBy: "Reciclando Sonrisas";
}
