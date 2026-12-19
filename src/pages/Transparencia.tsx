import type { Campaign, DonationReceipt, EscrowState, Milestone } from "../types/contracts";
import { explorerLink } from "../blockchain/escrow";
import { EscrowBarra } from "../components/EscrowBarra";
import { RegistroStellar } from "../components/RegistroStellar";
import { Glosario } from "../components/Glosario";
import { ChainBadge } from "../components/ChainBadge";
import { construirRegistro } from "../mocks/registroSim";
import type { Organization } from "../types/contracts";

export function Transparencia({ campaign, escrow, milestones, receipts, org, publicada }: {
  campaign: Campaign; escrow: EscrowState; milestones: Milestone[]; receipts: DonationReceipt[]; org: Organization; publicada: boolean;
}) {
  const eventos = construirRegistro({ org, campaign, publicada, escrow, receipts, milestones });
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

      <EscrowBarra meta={campaign.goalCOP} entro={escrow.fundedCOP} liberado={escrow.releasedCOP} />
      <Glosario />

      <table>
        <thead><tr><th>Hito</th><th>Estado</th><th>Evidencia</th></tr></thead>
        <tbody>
          {ms.map((m) => (
            <tr key={m.id}><td>{m.title}</td><td>{m.status} <ChainBadge kind={m.status === "liberado" ? "liberado" : m.status === "pendiente" ? "pendiente" : "escrow"} /></td><td>{m.evidenceHash ?? "—"}</td></tr>
          ))}
        </tbody>
      </table>

      <h3 style={{ color: "#2e6b57" }}>Registro público</h3>
      <RegistroStellar eventos={eventos} />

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
