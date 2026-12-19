import type { Campaign, DonationReceipt, EscrowState, Milestone } from "../types/contracts";
import { explorerLink } from "../blockchain/escrow";

export function Transparencia({ campaign, escrow, milestones, receipts }: {
  campaign: Campaign; escrow: EscrowState; milestones: Milestone[]; receipts: DonationReceipt[];
}) {
  const ms = milestones.length ? milestones : campaign.milestones;
  const fmt = (n: number) => "$" + n.toLocaleString("es-CO");

  return (
    <section className="card">
      <h2>5. Transparencia</h2>
      <div className="metricas">
        <div className="metrica"><span className="muted">Entró</span><strong>{fmt(escrow.fundedCOP)}</strong></div>
        <div className="metrica"><span className="muted">Liberado</span><strong>{fmt(escrow.releasedCOP)}</strong></div>
        <div className="metrica"><span className="muted">Meta</span><strong>{fmt(campaign.goalCOP)}</strong></div>
      </div>

      <table>
        <thead><tr><th>Hito</th><th>Estado</th><th>Evidencia</th></tr></thead>
        <tbody>
          {ms.map((m) => (
            <tr key={m.id}><td>{m.title}</td><td>{m.status}</td><td>{m.evidenceHash ?? "—"}</td></tr>
          ))}
        </tbody>
      </table>

      <h3 style={{ color: "#2e6b57" }}>Transacciones</h3>
      {escrow.txHashes.length === 0 ? (
        <p className="muted">Aún no hay transacciones.</p>
      ) : (
        <ul>
          {escrow.txHashes.map((h) => (
            <li key={h}><a href={explorerLink(h)} target="_blank" rel="noreferrer">{h.slice(0, 12)}… en el explorador de Testnet</a></li>
          ))}
        </ul>
      )}

      <h3 style={{ color: "#2e6b57" }}>Certificados de donación</h3>
      {receipts.length === 0 ? <p className="muted">Aún no hay certificados.</p> :
        receipts.map((r) => <p key={r.receiptId}>{r.receiptId} · {fmt(r.amountCOP)} · emitido por {r.issuedBy}</p>)}
    </section>
  );
}
