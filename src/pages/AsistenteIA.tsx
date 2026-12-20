import { useState } from "react";
import { demoInvoices, demoRequests } from "../mocks/assistantData";
import type { DonationRequest, Invoice } from "../mocks/assistantData";
import { analyzeInvoice, analyzeRequest, fmt } from "../mocks/assistantSim";
import type { Analysis, Status } from "../mocks/assistantSim";

const ICONO: Record<Status, string> = { ok: "✔", warn: "!", bad: "✖" };
const DISPONIBLE: Record<Invoice["hito"], number> = { M1: 500000, M2: 250000, M3: 250000 };

function Checks({ analysis }: { analysis: Analysis }) {
  return (
    <>
      <div className="resumen-ia">
        <span className={"badge " + (analysis.recommendation === "aprobar" ? "" : "alerta")}>
          Sugerencia de la IA: {analysis.recommendation === "aprobar" ? "aprobar" : "revisar antes de aprobar"}
        </span>
        <p>{analysis.resumen}</p>
        <p className="muted">Puntaje de revisión: {analysis.score}/100 · la decisión final es de la fundación.</p>
      </div>
      <ul className="checks">
        {analysis.checks.map((c) => (
          <li key={c.label} className={"check-item " + c.status}>
            <span className="icono" aria-hidden="true">{ICONO[c.status]}</span>
            <div><strong>{c.label}</strong><div className="muted">{c.detail}</div></div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Facturas() {
  const [lista] = useState<Invoice[]>(demoInvoices);
  const [seleccion, setSeleccion] = useState<string>(demoInvoices[0].id);
  const [revisadas, setRevisadas] = useState<string[]>([]);

  const actual = lista.find((f) => f.id === seleccion) ?? lista[0];
  const analisis = analyzeInvoice(actual, DISPONIBLE[actual.hito]);

  return (
    <div className="grid-2">
      <section className="card">
        <h3>Facturas recibidas por revisar</h3>
        <p className="muted">Comprobantes cargados por los ejecutores de proyectos. Selecciona uno para ver el análisis de IA.</p>
        <ul className="lista">
          {lista.map((f) => (
            <li key={f.id}>
              <button className={"item " + (f.id === seleccion ? "on" : "")} onClick={() => setSeleccion(f.id)}>
                <strong>{f.concepto}</strong>
                <span className="muted">{f.proveedor} · {fmt(f.totalDeclarado)}</span>
                {revisadas.includes(f.id) && <span className="badge">revisada</span>}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h3>{actual.concepto}</h3>
        <p className="muted">{actual.proveedor} · NIT {actual.nit} · {actual.fecha} · hito {actual.hito}</p>
        <Checks analysis={analisis} />
        <button className="primary" disabled={revisadas.includes(actual.id)} onClick={() => setRevisadas([...revisadas, actual.id])}>
          {revisadas.includes(actual.id) ? "✔ Marcada como revisada" : "Marcar como revisada"}
        </button>
      </section>
    </div>
  );
}

function Solicitudes() {
  const [lista] = useState<DonationRequest[]>(demoRequests);
  const [seleccion, setSeleccion] = useState<string>(demoRequests[0].id);

  const actual = lista.find((r) => r.id === seleccion) ?? lista[0];
  const analisis = analyzeRequest(actual);

  return (
    <div className="grid-2">
      <section className="card">
        <h3>Solicitudes de iniciativas recibidas</h3>
        <p className="muted">Propuestas enviadas por organizaciones y usuarios para revisión de la fundación.</p>
        <ul className="lista">
          {lista.map((r) => (
            <li key={r.id}>
              <button className={"item " + (r.id === seleccion ? "on" : "")} onClick={() => setSeleccion(r.id)}>
                <strong>{r.iniciativa}</strong>
                <span className="muted">{r.organizacion} · {fmt(r.montoCOP)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h3>{actual.iniciativa}</h3>
        <p className="muted">{actual.organizacion} · {actual.categoria} · vence el {actual.fechaLimite}</p>
        <p>{actual.descripcion}</p>
        <Checks analysis={analisis} />
      </section>
    </div>
  );
}

export function AsistenteIA() {
  const [tab, setTab] = useState<"facturas" | "solicitudes">("facturas");
  return (
    <>
      <section className="hero">
        <h2>Asistente de IA</h2>
        <p>La IA lee, compara y sugiere. La fundación decide. Úsalo para revisar facturas y solicitudes de donación de iniciativas.</p>
        <span className="badge">Simulado · sin datos reales</span>
      </section>
      <nav className="tabs" aria-label="Asistente">
        <button className={"tab " + (tab === "facturas" ? "on" : "")} onClick={() => setTab("facturas")}>Revisar facturas</button>
        <button className={"tab " + (tab === "solicitudes" ? "on" : "")} onClick={() => setTab("solicitudes")}>Solicitudes de donación</button>
      </nav>
      {tab === "facturas" ? <Facturas /> : <Solicitudes />}
    </>
  );
}
