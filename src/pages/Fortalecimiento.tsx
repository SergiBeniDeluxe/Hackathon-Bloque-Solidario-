import { useState } from "react";
import type { Organization } from "../types/contracts";

const MODULOS = [
  { key: "portafolio", label: "Portafolio y marketing digital" },
  { key: "formulacion", label: "Formulación de proyectos" },
  { key: "tableroFinanciero", label: "Tablero financiero" },
] as const;

export function Fortalecimiento({ org, setOrg, esFundacion = false, onDone }: {
  org: Organization; setOrg: (o: Organization) => void; esFundacion?: boolean; onDone: () => void;
}) {
  const [ev, setEv] = useState({
    portafolio: org.moduleEvidence?.portafolio ?? "",
    formulacion: org.moduleEvidence?.formulacion ?? "",
    tableroFinanciero: org.moduleEvidence?.tableroFinanciero ?? "",
  });
  const [guardado, setGuardado] = useState("");
  const completos = Object.values(org.modulesDone).filter(Boolean).length;
  const listo = completos === MODULOS.length;
  const evidenciasListas = MODULOS.every((m) => ev[m.key].trim().length > 0);

  if (!esFundacion) {
    const guardar = () => {
      setOrg({ ...org, moduleEvidence: ev });
      setGuardado("Evidencias enviadas. La fundación las revisará para darte el Sello Renova.");
    };

    return (
      <section className="card">
        <h2>1. Fortalecimiento</h2>
        <p className="muted">
          Sube la evidencia de cada módulo para demostrar que completaste la formación y solicitar tu habilitación.
        </p>
        <span className="badge">{completos}/3 validados por la fundación</span>
        <div style={{ marginTop: 14, display: "grid", gap: 12 }}>
          {MODULOS.map((m) => (
            <div key={m.key} className="milestone" style={{ margin: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <strong>{m.label}</strong>
                <span className={"badge " + (org.modulesDone[m.key] ? "" : "alerta")}>
                  {org.modulesDone[m.key] ? "✔ Validado por la fundación" : "Pendiente de validación"}
                </span>
              </div>
              <textarea
                rows={2}
                placeholder={`Describe o pega el enlace de tu evidencia de ${m.label.toLowerCase()}`}
                value={ev[m.key]}
                onChange={(e) => setEv({ ...ev, [m.key]: e.target.value })}
              />
            </div>
          ))}
        </div>
        {guardado && <p className="aviso-ok" style={{ marginTop: 10 }}>{guardado}</p>}
        <div className="acciones">
          <button className="primary" type="button" disabled={!evidenciasListas} onClick={guardar}>
            Enviar evidencias a revisión
          </button>
          <button className="secundario" type="button" onClick={onDone}>
            Ver estado de habilitación
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>1. Fortalecimiento</h2>
      <p className="muted">
        Revisa los entregables enviados por <strong>{org.alias}</strong> y valida los 3 módulos de Renova para habilitar la organización.
      </p>
      <span className="badge">{completos}/3 módulos validados</span>
      <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
        {MODULOS.map((m) => {
          const evidencia = org.moduleEvidence?.[m.key];
          return (
            <div key={m.key} className="milestone" style={{ margin: 0 }}>
              <label className="check" style={{ padding: 0 }}>
                <input type="checkbox" checked={org.modulesDone[m.key]}
                  onChange={(e) => setOrg({ ...org, modulesDone: { ...org.modulesDone, [m.key]: e.target.checked } })} />
                <span>{m.label}</span>
              </label>
              <p className="muted" style={{ margin: "6px 0 0 30px" }}>
                <strong>Entregable enviado:</strong> {evidencia || "Sin entregable registrado aún."}
              </p>
            </div>
          );
        })}
      </div>
      <button className="primary" disabled={!listo} onClick={onDone}>Continuar a habilitación</button>
    </section>
  );
}
