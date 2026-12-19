import { useState } from "react";
import type { Campaign, EscrowState, DonationReceipt, Milestone, Organization } from "./types/contracts";
import { demoCampaign, demoOrg } from "./mocks/demoData";
import { draftCampaign, reviewEvidence } from "./services/aiAssistant";
import { createEscrow, explorerLink, fund, releaseMilestone } from "./blockchain/escrow";
import { issueReceipt } from "./services/certificate";
import { useWallet } from "./hooks/useWallet";

const PASOS = ["Fortalecimiento", "Habilitación", "Campaña", "Donación protegida", "Transparencia"];

export default function App() {
  const [paso, setPaso] = useState(0);
  const [org, setOrg] = useState<Organization>(demoOrg);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [published, setPublished] = useState(false);
  const [escrow, setEscrow] = useState<EscrowState>(createEscrow());
  const [receipts, setReceipts] = useState<DonationReceipt[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const { address, connect, connected } = useWallet();

  const modulesOk = Object.values(org.modulesDone).every(Boolean);

  return (
    <>
      <header className="top"><strong>RENOVA</strong> · Reciclando Sonrisas · Testnet de Stellar</header>
      <div className="wrap">
        <nav className="steps">
          {PASOS.map((p, i) => (
            <button key={p} className={i === paso ? "on" : ""} onClick={() => setPaso(i)}>
              {i + 1}. {p}
            </button>
          ))}
        </nav>

        {paso === 0 && (
          <section className="card">
            <h2>1. Fortalecimiento</h2>
            <p className="muted">La organización completa los 3 módulos de Renova.</p>
            {(["portafolio", "formulacion", "tableroFinanciero"] as const).map((k) => (
              <label key={k} style={{ display: "block", margin: "6px 0" }}>
                <input type="checkbox" style={{ width: "auto" }} checked={org.modulesDone[k]}
                  onChange={(e) => setOrg({ ...org, modulesDone: { ...org.modulesDone, [k]: e.target.checked } })} />
                {{ portafolio: "Portafolio y marketing", formulacion: "Formulación de proyectos", tableroFinanciero: "Tablero financiero" }[k]}
              </label>
            ))}
            <button className="primary" disabled={!modulesOk} onClick={() => setPaso(1)}>Continuar</button>
          </section>
        )}

        {paso === 1 && (
          <section className="card">
            <h2>2. Habilitación · Sello Renova</h2>
            {!org.sello.issued ? (
              <>
                <p className="muted">La fundación revisa los módulos y otorga el sello para habilitar pedidos de fondos.</p>
                <button className="primary" onClick={() => setOrg({ ...org, sello: { issued: true, credentialId: "SR-" + Math.random().toString(36).slice(2, 8).toUpperCase(), txHash: "pendiente-simulado" } })}>
                  Otorgar Sello Renova (fundación)
                </button>
              </>
            ) : (
              <>
                <span className="badge">✔ Sello Renova verificado</span>
                <p className="muted">ID anónimo: {org.sello.credentialId}. La organización ya puede publicar campañas.</p>
              </>
            )}
            <button className="primary" disabled={!org.sello.issued} onClick={() => setPaso(2)}>Continuar</button>
          </section>
        )}

        {paso === 2 && <CampaignStep org={org} campaign={campaign} setCampaign={setCampaign} published={published} setPublished={setPublished} onNext={() => setPaso(3)} />}

        {paso === 3 && campaign && published && (
          <DonationStep campaign={campaign} milestones={milestones} setMilestones={setMilestones} escrow={escrow} setEscrow={setEscrow}
            receipts={receipts} setReceipts={setReceipts} address={address} connect={connect} connected={connected} onNext={() => setPaso(4)} />
        )}
        {paso === 3 && !(campaign && published) && <section className="card"><p>Primero publica la campaña en el paso 3.</p></section>}

        {paso === 4 && campaign && (
          <TransparencyStep campaign={campaign} escrow={escrow} milestones={milestones} receipts={receipts} />
        )}
      </div>
    </>
  );
}

function CampaignStep({ org, campaign, setCampaign, published, setPublished, onNext }: {
  org: Organization; campaign: Campaign | null; setCampaign: (c: Campaign) => void;
  published: boolean; setPublished: (v: boolean) => void; onNext: () => void;
}) {
  const [idea, setIdea] = useState(demoCampaign.description);
  const [goal, setGoal] = useState(1_000_000);
  const [notes, setNotes] = useState<string[]>([]);

  const generar = () => {
    const d = draftCampaign(idea, goal);
    setNotes(d.notes ?? []);
    setCampaign({
      id: demoCampaign.id, orgId: org.id, title: d.title ?? "", description: d.description ?? "",
      goalCOP: goal, deliverables: demoCampaign.deliverables, milestones: d.milestones ?? [],
    });
    setPublished(false);
  };

  return (
    <section className="card">
      <h2>3. Campaña</h2>
      <p className="muted">La IA ayuda a redactar la campaña a partir de tu idea. Tú decides y publicas.</p>
      <textarea rows={3} value={idea} onChange={(e) => setIdea(e.target.value)} />
      <input type="number" value={goal} onChange={(e) => setGoal(Number(e.target.value))} />
      <button className="primary" onClick={generar}>✨ Redactar con IA</button>
      {campaign && (
        <div style={{ marginTop: 12 }}>
          <h3>{campaign.title}</h3>
          <p>{campaign.description}</p>
          <p>Meta: ${campaign.goalCOP.toLocaleString("es-CO")} COP</p>
          <table>
            <thead><tr><th>Hito</th><th>Monto (COP)</th></tr></thead>
            <tbody>{campaign.milestones.map((m) => <tr key={m.id}><td>{m.title}</td><td>${m.amountCOP.toLocaleString("es-CO")}</td></tr>)}</tbody>
          </table>
          {notes.map((n) => <p key={n} className="muted">{n}</p>)}
          <button className="primary" disabled={published} onClick={() => setPublished(true)}>{published ? "Campaña publicada" : "Publicar campaña"}</button>
          <button className="primary" style={{ marginLeft: 8 }} disabled={!published} onClick={onNext}>Ir a donaciones</button>
        </div>
      )}
    </section>
  );
}

function DonationStep({ campaign, milestones, setMilestones, escrow, setEscrow, receipts, setReceipts, address, connect, connected, onNext }: {
  campaign: Campaign; milestones: Milestone[]; setMilestones: (m: Milestone[]) => void; escrow: EscrowState; setEscrow: (e: EscrowState) => void;
  receipts: DonationReceipt[]; setReceipts: (r: DonationReceipt[]) => void; address: string | null; connect: () => void; connected: boolean; onNext: () => void;
}) {
  const [amount, setAmount] = useState(500_000);
  const [evidence, setEvidence] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const ms: Milestone[] = milestones.length ? milestones : campaign.milestones;
  const setMs = (next: Milestone[]) => setMilestones(next);

  const donar = () => {
    if (!connected) return setMsg("Conecta tu wallet de Testnet primero.");
    const { state, txHash } = fund(escrow, amount);
    setEscrow(state);
    setReceipts([...receipts, issueReceipt(campaign.id, amount, txHash)]);
    setMsg(`Donación protegida en escrow. Transacción: ${txHash.slice(0, 10)}…`);
  };

  const enviarEvidencia = (m: Milestone) => {
    const text = evidence[m.id] ?? "";
    const review = reviewEvidence(m, text);
    setMs(ms.map((x) => (x.id === m.id ? { ...x, status: "evidencia_enviada", evidenceHash: "sha256:" + text.length + "-simulado", aiReview: review } : x)));
  };

  const aprobar = (m: Milestone) => setMs(ms.map((x) => (x.id === m.id ? { ...x, status: "aprobado" } : x)));

  const liberar = (m: Milestone) => {
    try {
      const { state } = releaseMilestone(escrow, m);
      setEscrow(state);
      setMs(ms.map((x) => (x.id === m.id ? { ...x, status: "liberado" } : x)));
      setMsg(`Hito "${m.title}" liberado.`);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  return (
    <section className="card">
      <h2>4. Donación protegida (escrow)</h2>
      {!connected ? <button className="primary" onClick={connect}>Conectar wallet Varial (Testnet)</button> : <p className="muted">Wallet: {address}</p>}
      <p><span className="badge">✔ Donante verificado por la fundación</span></p>

      <h3>Donar</h3>
      <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
      <button className="primary" onClick={donar}>Donar al escrow</button>
      <p>En escrow: ${escrow.fundedCOP.toLocaleString("es-CO")} · Liberado: ${escrow.releasedCOP.toLocaleString("es-CO")}</p>

      <h3>Hitos</h3>
      {ms.map((m) => (
        <div key={m.id} className="card">
          <strong>{m.title}</strong> · ${m.amountCOP.toLocaleString("es-CO")} · <em>{m.status}</em>
          {m.status === "pendiente" && (
            <>
              <textarea rows={2} placeholder="Describe la evidencia (sin nombres ni cédulas)" value={evidence[m.id] ?? ""}
                onChange={(e) => setEvidence({ ...evidence, [m.id]: e.target.value })} />
              <button className="primary" onClick={() => enviarEvidencia(m)}>Subir evidencia</button>
            </>
          )}
          {m.aiReview && (
            <div>
              <p className="muted">Revisión de IA: {m.aiReview.verdict} ({m.aiReview.score}/100)</p>
              {m.aiReview.reasons.map((r) => <p key={r} className="muted">· {r}</p>)}
            </div>
          )}
          {m.status === "evidencia_enviada" && <button className="primary" onClick={() => aprobar(m)}>Aprobar (fundación)</button>}
          {m.status === "aprobado" && <button className="primary" onClick={() => liberar(m)}>Liberar fondos del hito</button>}
        </div>
      ))}
      {msg && <p>{msg}</p>}
      <button className="primary" onClick={onNext}>Ver transparencia</button>
    </section>
  );
}

function TransparencyStep({ campaign, escrow, milestones, receipts }: {
  campaign: Campaign; escrow: EscrowState; milestones: Milestone[]; receipts: DonationReceipt[];
}) {
  const ms = milestones.length ? milestones : campaign.milestones;
  return (
    <section className="card">
      <h2>5. Transparencia</h2>
      <p>Entró: <strong>${escrow.fundedCOP.toLocaleString("es-CO")}</strong> · Liberado: <strong>${escrow.releasedCOP.toLocaleString("es-CO")}</strong> · Meta: ${campaign.goalCOP.toLocaleString("es-CO")}</p>
      <table>
        <thead><tr><th>Hito</th><th>Estado</th><th>Evidencia</th></tr></thead>
        <tbody>{ms.map((m) => <tr key={m.id}><td>{m.title}</td><td>{m.status}</td><td>{m.evidenceHash ?? "—"}</td></tr>)}</tbody>
      </table>
      <h3>Transacciones</h3>
      {escrow.txHashes.length === 0 ? <p className="muted">Aún no hay transacciones.</p> :
        <ul>{escrow.txHashes.map((h) => <li key={h}><a href={explorerLink(h)} target="_blank" rel="noreferrer">{h.slice(0, 12)}… en el explorador de Testnet</a></li>)}</ul>}
      <h3>Certificados de donación</h3>
      {receipts.map((r) => <p key={r.receiptId}>{r.receiptId} · ${r.amountCOP.toLocaleString("es-CO")} · emitido por {r.issuedBy}</p>)}
    </section>
  );
}
