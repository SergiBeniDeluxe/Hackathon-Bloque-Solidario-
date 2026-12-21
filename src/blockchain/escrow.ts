// Adaptador de escrow. Los aportes son pagos reales de USDC en Stellar Testnet (ver pagoUsdc.ts).
// La liberación de hitos sigue simulada hasta conectar el escrow de Trustless Work.
import type { EscrowState, Milestone } from "../types/contracts";
import { pagarUsdc } from "./pagoUsdc";

// Tasa de DEMOSTRACIÓN: pesos por cada USDC de testnet. No es una tasa real de mercado.
export const TASA_COP_POR_USDC = 25000;

const EXPLORER = "https://stellar.expert/explorer/testnet/tx/";
let counter = 1000;
const fakeHash = () => Array.from({ length: 64 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

export function explorerLink(txHash: string) {
  return EXPLORER + txHash;
}

export function createEscrow(): EscrowState {
  return { escrowId: `ESC-${++counter}`, fundedCOP: 0, releasedCOP: 0, txHashes: [] };
}

// Aporte real: el donante firma un pago de USDC en Varial y se registra su hash verificable.
export async function fund(
  state: EscrowState,
  amountCOP: number,
  origen: string,
): Promise<{ state: EscrowState; txHash: string }> {
  const txHash = await pagarUsdc(origen, amountCOP / TASA_COP_POR_USDC);
  return { txHash, state: { ...state, fundedCOP: state.fundedCOP + amountCOP, txHashes: [...state.txHashes, txHash] } };
}

// Solo libera si el hito fue aprobado por la fundación y hay fondos suficientes.
export function releaseMilestone(state: EscrowState, milestone: Milestone): { state: EscrowState; txHash: string } {
  if (milestone.status !== "aprobado") throw new Error("El hito debe estar aprobado por la fundación.");
  if (state.fundedCOP - state.releasedCOP < milestone.amountCOP) throw new Error("Fondos insuficientes en el escrow.");
  const txHash = fakeHash();
  return {
    txHash,
    state: { ...state, releasedCOP: state.releasedCOP + milestone.amountCOP, txHashes: [...state.txHashes, txHash] },
  };
}
