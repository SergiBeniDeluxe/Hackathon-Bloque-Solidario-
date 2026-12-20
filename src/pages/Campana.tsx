import { useState } from "react";
import type { Campaign, Organization } from "../types/contracts";
import { draftCampaign } from "../services/aiAssistant";
import { demoCampaign } from "../mocks/demoData";

export function Campana({ org, campaign, setCampaign, published, setPublished, esFundacion = false, onNext }: {
  org: Organization; campaign: Campaign | null; setCampaign: (c: Campaign) => void;
  published: boolean; setPublished: (v: boolean) => void; esFundacion?: boolean; onNext: () => void;
}) {
  const [idea, setIdea] = useState(demoCampaign.description);
  const [goal, setGoal] = useState(1_000_000);
  const [notes, setNotes] = useState<string[]>([]);

  const redactar = () => {
    const d = draftCampaign(idea, goal);
    setNotes(d.notes ?? []);
    setCampaign({
      id: demoCampaign.id, orgId: org.id, title: d.title ?? "", description: d.description ?? "",
      goalCOP: goal, deliverables: demoCampaign.deliverables, milestones: d.milestones ?? [],
    });
    setPublished(false);
  };

  if (esFundacion) {
    return (
      <section className="card">
        <h2>3. Campaña publicada por la organización</h2>
        {!campaign ? (
          <p className="muted">La organización aún no ha redactado ni publicado su campaña.</p>
        ) : (
          <>
            <span className={"badge " + (published ? "" : "alerta")}>
              {published ? "✔ Campaña publicada" : "Borrador en preparación"}
            </span>
            <h3 style={{ color: "#2e6b57" }}>{campaign.title}</h3>
            <p>{campaign.description}</p>
            <p><strong>Meta:</strong> ${campaign.goalCOP.toLocaleString("es-CO")} COP</p>
            <table>
              <thead><tr><th>Hito</th><th>Monto (COP)</th></tr></thead>
              <tbody>
                {campaign.milestones.map((m) => (
                  <tr key={m.id}><td>{m.title}</td><td>${m.amountCOP.toLocaleString("es-CO")}</td></tr>
                ))}
              </tbody>
            </table>
            <button className="primary" style={{ marginTop: 14 }} onClick={onNext}>Ver donaciones y hitos</button>
          </>
        )}
      </section>
    );
  }

  return (
    <section className="card">
      <h2>3. Campaña</h2>
      <p className="muted">La IA te ayuda a redactar la campaña a partir de tu idea. Tú decides y publicas.</p>
      <label className="muted">Idea del proyecto</label>
      <textarea rows={3} value={idea} onChange={(e) => setIdea(e.target.value)} />
      <label className="muted">Meta en COP</label>
      <input type="number" value={goal} onChange={(e) => setGoal(Number(e.target.value))} />
      <button className="secundario" onClick={redactar}>✨ Redactar con IA</button>

      {campaign && (
        <div style={{ marginTop: 16 }}>
          <h3 style={{ color: "#2e6b57" }}>{campaign.title}</h3>
          <p>{campaign.description}</p>
          <p><strong>Meta:</strong> ${campaign.goalCOP.toLocaleString("es-CO")} COP</p>
          <table>
            <thead><tr><th>Hito</th><th>Monto (COP)</th></tr></thead>
            <tbody>
              {campaign.milestones.map((m) => (
                <tr key={m.id}><td>{m.title}</td><td>${m.amountCOP.toLocaleString("es-CO")}</td></tr>
              ))}
            </tbody>
          </table>
          {notes.map((n) => <p key={n} className="muted">{n}</p>)}
          <button className="primary" disabled={published} onClick={() => setPublished(true)}>
            {published ? "✔ Campaña publicada" : "Publicar campaña"}
          </button>
          <button className="secundario" style={{ marginLeft: 8 }} disabled={!published} onClick={onNext}>Ir a donaciones</button>
        </div>
      )}
    </section>
  );
}
