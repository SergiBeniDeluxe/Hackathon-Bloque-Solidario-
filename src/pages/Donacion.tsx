import { useState } from "react";
import { ChainBadge } from "../components/ChainBadge";
import type { Campaign, DonationReceipt, EscrowState, Milestone } from "../types/contracts";
import { fund, releaseMilestone } from "../blockchain/escrow";
import { issueReceipt } from "../services/certificate";
import { demoRequests } from "../mocks/assistantData";

type Wallet = { address: string | null; error: string | null; connect: () => void; connectDemo: () => void; connected: boolean };

export function Donacion({ campaign, milestones, setMilestones, escrow, setEscrow, receipts, setReceipts, wallet, esFundacion = false, onNext }: {
  campaign: Campaign; milestones: Milestone[]; setMilestones: (m: Milestone[]) => void;
  escrow: EscrowState; setEscrow: (e: EscrowState) => void;
  receipts: DonationReceipt[]; setReceipts: (r: DonationReceipt[]) => void;
  wallet: Wallet; esFundacion?: boolean; onNext: () => void;
}) {
  const campanasActivas: { id: string; titulo: string; organizacion: string; metaCOP: number }[] = [
    { id: campaign.id, titulo: campaign.title, organizacion: "Grupo de danza y reciclaje · Sello Renova", metaCOP: campaign.goalCOP },
    ...demoRequests.map((r) => ({ id: r.id, titulo: r.iniciativa, organizacion: r.organizacion, metaCOP: r.montoCOP })),
  ];
  const [campanaId, setCampanaId] = useState(campanasActivas[0].id);
  const [amount, setAmount] = useState(25_000);
  const [msg, setMsg] = useState("");
  const ms = milestones.length ? milestones : campaign.milestones;
  const campanaActual = campanasActivas.find((c) => c.id === campanaId) ?? campanasActivas[0];

  const donar = async () => {
    if (!wallet.connected || !wallet.address) return setMsg("Conecta tu wallet de Testnet primero.");
    setMsg("Firma el aporte en tu wallet Varial…");
    try {
      const { state, txHash } = await fund(escrow, amount, wallet.address);
      setEscrow(state);
      setReceipts([...receipts, issueReceipt(campanaActual.id, amount, txHash)]);
      setMsg(`Aporte a "${campanaActual.titulo}" confirmado en Stellar Testnet. Transacción: ${txHash.slice(0, 10)}…`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "No se pudo completar el aporte.");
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
      <h2>{esFundacion ? "4. Gestión de escrow y cofinanciación" : "4. Donar a una campaña activa"}</h2>
      <p>
        <span className="badge">{esFundacion ? "Modo Fundación (Admin)" : "✔ Donante"}</span>{" "}
        <span className="chain escrow">🔒 Tu aporte queda protegido en escrow</span>
      </p>
      <p className="muted">
        {esFundacion
          ? "La fundación puede cofinanciar campañas activas y aprobar o liberar hitos cuando el solicitante sube sus facturas."
          : "Elige una campaña activa para apoyar. El dinero queda en escrow y solo se libera cuando la fundación aprueba cada factura."}
      </p>

      <h3 style={{ color: "#2e6b57" }}>Elige una campaña activa</h3>
      <div className="campanas-grid">
        {campanasActivas.map((c) => (
          <button
            key={c.id}
            type="button"
            className={"item " + (c.id === campanaId ? "on" : "")}
            onClick={() => { setCampanaId(c.id); setMsg(""); }}
          >
            <strong>{c.titulo}</strong>
            <span className="muted">{c.organizacion} · Meta ${c.metaCOP.toLocaleString("es-CO")} COP</span>
          </button>
        ))}
      </div>

      {!wallet.connected ? (
        <div style={{ marginTop: 14 }}>
          <button className="primary" onClick={wallet.connect}>Conectar wallet Varial (Testnet)</button>
          <button className="secundario" style={{ marginLeft: 8 }} onClick={wallet.connectDemo}>Usar wallet de demostración</button>
          {wallet.error && <p className="muted">{wallet.error}</p>}
        </div>
      ) : (
        <p className="muted" style={{ marginTop: 14 }}>Wallet conectada: {wallet.address}</p>
      )}

      <h3 style={{ color: "#2e6b57" }}>Aportar a: {campanaActual.titulo}</h3>
      <input type="number" min={1000} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
      <button className="primary" onClick={donar}>Donar al escrow</button>
      <p><strong>En escrow:</strong> ${escrow.fundedCOP.toLocaleString("es-CO")} · <strong>Liberado:</strong> ${escrow.releasedCOP.toLocaleString("es-CO")}</p>

      {!esFundacion && (
        <div className="milestone">
          <strong>Estado de donaciones recibidas en tu campaña</strong>
          {receipts.length === 0 ? (
            <p className="muted" style={{ marginBottom: 0 }}>Aún no has recibido donaciones en escrow.</p>
          ) : (
            <ul className="lista" style={{ marginBottom: 0 }}>
              {receipts.map((r, idx) => (
                <li key={r.txHash + "-" + idx}>
                  ✔ Aporte recibido por <strong>${r.amountCOP.toLocaleString("es-CO")} COP</strong> · tx <code>{r.txHash.slice(0, 10)}…</code>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <h3 style={{ color: "#2e6b57" }}>Hitos de la campaña</h3>
      {ms.map((m) => (
        <div key={m.id} className="milestone">
          <strong>{m.title}</strong> · ${m.amountCOP.toLocaleString("es-CO")} · <span className="badge">{m.status}</span>{" "}
          <ChainBadge kind={m.status === "liberado" ? "liberado" : m.status === "pendiente" ? "pendiente" : "escrow"} />
          {m.aiReview && (
            <div className="review">
              <span className={"badge " + (m.aiReview.verdict === "coherente" ? "" : "alerta")}>
                Revisión de IA: {m.aiReview.verdict} ({m.aiReview.score}/100)
              </span>
              {m.aiReview.reasons.map((r) => <p key={r} className="muted">· {r}</p>)}
            </div>
          )}
          {esFundacion && m.status === "evidencia_enviada" && <button className="primary" onClick={() => aprobar(m)}>Aprobar (fundación)</button>}
          {esFundacion && m.status === "aprobado" && <button className="primary" onClick={() => liberar(m)}>Liberar fondos del hito</button>}
          {!esFundacion && m.status === "pendiente" && <p className="muted">En espera de que el ejecutor del proyecto cargue su factura.</p>}
          {!esFundacion && m.status === "evidencia_enviada" && <p className="muted">Factura en revisión por la fundación.</p>}
          {!esFundacion && m.status === "aprobado" && <p className="muted">Aprobado por la fundación · pendiente de liberación.</p>}
        </div>
      ))}
      {msg && <p><strong>{msg}</strong></p>}
      <button className="primary" onClick={onNext}>Ver transparencia</button>
    </section>
  );
}
