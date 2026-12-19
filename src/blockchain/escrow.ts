// Adaptador de escrow. Hoy: simulación en Testnet (mock) con la misma forma que usará Trustless Work.
// Para conectar la API real: reemplazar las funciones por llamadas a dev.api/beta.api con x-api-key.
import type { EscrowState, Milestone } from "../types/contracts";

const EXPLORER = "https://stellar.expert/explorer/testnet/tx/";
let counter = 1000;
const fakeHash = () => Array.from({ length: 64 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

export function explorerLink(txHash: string) {
  return EXPLORER + txHash;
}

export function createEscrow(): EscrowState {
  return { escrowId: `ESC-${++counter}`, fundedCOP: 0, releasedCOP: 0, txHashes: [] };
}

export function fund(state: EscrowState, amountCOP: number): { state: EscrowState; txHash: string } {
  const txHash = fakeHash();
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
