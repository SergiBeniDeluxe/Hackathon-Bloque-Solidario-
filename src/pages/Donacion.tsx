import { useState } from "react";
import { ChainBadge } from "../components/ChainBadge";
import type { Campaign, DonationReceipt, EscrowState, Milestone } from "../types/contracts";
import { fund, releaseMilestone } from "../blockchain/escrow";
import { reviewEvidenceRemote } from "../services/aiClient";
import { issueReceipt } from "../services/certificate";
import { saveEvidence } from "../services/evidence";

type Wallet = { address: string | null; error: string | null; connect: () => void; connectDemo: () => void; connected: boolean };

export function Donacion({ campaign, milestones, setMilestones, escrow, setEscrow, receipts, setReceipts, wallet, onNext }: {
  campaign: Campaign; milestones: Milestone[]; setMilestones: (m: Milestone[]) => void;
  escrow: EscrowState; setEscrow: (e: EscrowState) => void;
  receipts: DonationReceipt[]; setReceipts: (r: DonationReceipt[]) => void;
  wallet: Wallet; onNext: () => void;
}) {
  const [amount, setAmount] = useState(25_000);
  const [evidence, setEvidence] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const ms = milestones.length ? milestones : campaign.milestones;

  const donar = async () => {
    if (!wallet.connected || !wallet.address) return setMsg("Conecta tu wallet de Testnet primero.");
    setMsg("Firma la donación en tu wallet Varial…");
    try {
      const { state, txHash } = await fund(escrow, amount, wallet.address);
      setEscrow(state);
      setReceipts([...receipts, issueReceipt(campaign.id, amount, txHash)]);
      setMsg(`Donación confirmada en Stellar Testnet. Transacción: ${txHash.slice(0, 10)}…`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "No se pudo completar la donación.");
    }
  };

  const enviarEvidencia = async (m: Milestone) => {
    const text = evidence[m.id] ?? "";
    try {
      // La evidencia se guarda off-chain y solo su hash se usa como referencia.
      const stored = await saveEvidence(campaign.id, m.id, text);
      const review = await reviewEvidenceRemote(m, text);
      setMilestones(ms.map((x) => (x.id === m.id ? { ...x, status: "evidencia_enviada", evidenceHash: stored.hash, aiReview: review } : x)));
      setMsg("");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "No se pudo guardar la evidencia.");
    }
  };

  const aprobar = (m: Milestone) => setMilestones(ms.map((x) => (x.id === m.id ? { ...x, status: "aprobado" } : x)));

  const liberar = (m: Milestone) => {
    try {
      const { state } = releaseMilestone(escrow, m);
      setEscrow(state);
      setMilestones(ms.map((x) => (x.id === m.id ? { ...x, status: "liberado" } : x)));
      setMsg(`Hito "${m.title}" liberado.`);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  return (
    <section className="card">
      <h2>4. Donación protegida</h2>
      <p><span className="badge">✔ Donante verificado por la fundación</span> <span className="chain escrow">🔒 Tu aporte queda protegido en escrow</span></p>
      <p className="muted">El dinero no pasa a la organización hasta que cada hito se apruebe. Así se sabe en qué se usa.</p>

      {!wallet.connected ? (
        <>
          <button className="primary" onClick={wallet.connect}>Conectar wallet Varial (Testnet)</button>
          <button className="secundario" style={{ marginLeft: 8 }} onClick={wallet.connectDemo}>Usar wallet de demostración</button>
          {wallet.error && <p className="muted">{wallet.error}</p>}
        </>
      ) : (
        <p className="muted">Wallet conectada: {wallet.address}</p>
      )}

      <h3 style={{ color: "#2e6b57" }}>Donar</h3>
      <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
      <button className="primary" onClick={donar}>Donar al escrow</button>
      <p><strong>En escrow:</strong> ${escrow.fundedCOP.toLocaleString("es-CO")} · <strong>Liberado:</strong> ${escrow.releasedCOP.toLocaleString("es-CO")}</p>

      <h3 style={{ color: "#2e6b57" }}>Hitos</h3>
      {ms.map((m) => (
        <div key={m.id} className="milestone">
          <strong>{m.title}</strong> · ${m.amountCOP.toLocaleString("es-CO")} · <span className="badge">{m.status}</span> <ChainBadge kind={m.status === "liberado" ? "liberado" : m.status === "pendiente" ? "pendiente" : "escrow"} />
          {m.status === "pendiente" && (
            <>
              <textarea rows={2} placeholder="Describe la evidencia (sin nombres ni cédulas)" value={evidence[m.id] ?? ""}
                onChange={(e) => setEvidence({ ...evidence, [m.id]: e.target.value })} />
              <button className="secundario" onClick={() => void enviarEvidencia(m)}>Subir evidencia</button>
            </>
          )}
          {m.aiReview && (
            <div className="review">
              <span className={"badge " + (m.aiReview.verdict === "coherente" ? "" : "alerta")}>
                Revisión de IA: {m.aiReview.verdict} ({m.aiReview.score}/100)
              </span>
              {m.aiReview.reasons.map((r) => <p key={r} className="muted">· {r}</p>)}
            </div>
          )}
          {m.status === "evidencia_enviada" && <button className="primary" onClick={() => aprobar(m)}>Aprobar (fundación)</button>}
          {m.status === "aprobado" && <button className="primary" onClick={() => liberar(m)}>Liberar fondos del hito</button>}
        </div>
      ))}
      {msg && <p><strong>{msg}</strong></p>}
      <button className="primary" onClick={onNext}>Ver transparencia</button>
    </section>
  );
}
