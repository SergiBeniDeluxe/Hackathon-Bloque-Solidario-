import type { Organization } from "../types/contracts";

const MODULOS = [
  { key: "portafolio", label: "Portafolio y marketing digital" },
  { key: "formulacion", label: "Formulación de proyectos" },
  { key: "tableroFinanciero", label: "Tablero financiero" },
] as const;

export function Fortalecimiento({ org, setOrg, onDone }: {
  org: Organization; setOrg: (o: Organization) => void; onDone: () => void;
}) {
  const completos = Object.values(org.modulesDone).filter(Boolean).length;
  const listo = completos === MODULOS.length;

  return (
    <section className="card">
      <h2>1. Fortalecimiento</h2>
      <p className="muted">Completa los 3 módulos de Renova para habilitar la organización.</p>
      <span className="badge">{completos}/3 módulos</span>
      <div style={{ marginTop: 12 }}>
        {MODULOS.map((m) => (
          <label key={m.key} className="check">
            <input type="checkbox" checked={org.modulesDone[m.key]}
              onChange={(e) => setOrg({ ...org, modulesDone: { ...org.modulesDone, [m.key]: e.target.checked } })} />
            {m.label}
          </label>
        ))}
      </div>
      <button className="primary" disabled={!listo} onClick={onDone}>Continuar a habilitación</button>
    </section>
  );
}
