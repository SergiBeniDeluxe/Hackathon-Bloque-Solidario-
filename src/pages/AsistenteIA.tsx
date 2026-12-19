import { useState } from "react";
import { demoInvoices, demoRequests } from "../mocks/assistantData";
import type { DonationRequest, Invoice } from "../mocks/assistantData";
import { analyzeInvoice, analyzeRequest, draftRequest, fmt } from "../mocks/assistantSim";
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
  const [lista, setLista] = useState<Invoice[]>(demoInvoices);
  const [seleccion, setSeleccion] = useState<string>(demoInvoices[0].id);
  const [revisadas, setRevisadas] = useState<string[]>([]);
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState("");

  const actual = lista.find((f) => f.id === seleccion) ?? lista[0];
  const analisis = analyzeInvoice(actual, DISPONIBLE[actual.hito]);

  const subir = (file: File | undefined) => {
    if (!file) return;
    setLeyendo(true);
    setAviso("");
    // Lectura simulada: la IA "extrae" los datos y los compara con la factura de demostración.
    setTimeout(() => {
      setLeyendo(false);
      setSeleccion("F-002");
      setAviso(`Leímos "${file.name}" (simulado). Revisa los datos extraídos y confirma.`);
    }, 1200);
  };

  return (
    <div className="grid-2">
      <section className="card">
        <h3>Subir factura</h3>
        <p className="muted">Sube una foto o PDF. La IA extrae los datos y los compara con el hito.</p>
        <label className="upload">
          <input type="file" accept="image/*,application/pdf" onChange={(e) => subir(e.target.files?.[0])} />
          <span>Elegir archivo</span>
        </label>
        {leyendo && <p className="muted"><span className="spinner" /> Leyendo la factura…</p>}
        {aviso && <p className="aviso">{aviso}</p>}

        <h3>Facturas del proyecto</h3>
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
  const [lista, setLista] = useState<DonationRequest[]>(demoRequests);
  const [seleccion, setSeleccion] = useState<string>(demoRequests[0].id);
  const [texto, setTexto] = useState("");
  const [borrador, setBorrador] = useState<ReturnType<typeof draftRequest> | null>(null);

  const actual = lista.find((r) => r.id === seleccion) ?? lista[0];
  const analisis = analyzeRequest(actual);

  const analizarTexto = () => {
    if (!texto.trim()) return;
    setBorrador(draftRequest(texto));
  };

  const agregar = () => {
    if (!borrador) return;
    const nueva: DonationRequest = {
      id: "R-" + String(lista.length + 1).padStart(3, "0"),
      organizacion: "Tu organización",
      fechaLimite: "2027-02-28",
      ...borrador,
    };
    setLista([...lista, nueva]);
    setSeleccion(nueva.id);
    setBorrador(null);
    setTexto("");
  };

  return (
    <div className="grid-2">
      <section className="card">
        <h3>Nueva solicitud</h3>
        <p className="muted">Cuenta tu iniciativa con tus palabras. La IA prepara el borrador para que lo revises.</p>
        <textarea rows={4} placeholder="Ej.: Queremos una huerta con los restos de cocina del barrio, para 20 familias. Necesitamos $800.000." value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button className="secundario" onClick={analizarTexto} disabled={!texto.trim()}>✨ Preparar borrador con IA</button>
        {borrador && (
          <div className="borrador">
            <p><strong>{borrador.iniciativa}</strong></p>
            <p className="muted">Categoría: {borrador.categoria} · Monto: {fmt(borrador.montoCOP)}</p>
            <button className="primary" onClick={agregar}>Agregar a las solicitudes</button>
          </div>
        )}

        <h3>Solicitudes de iniciativas</h3>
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
