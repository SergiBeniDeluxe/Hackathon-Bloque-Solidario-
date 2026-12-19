import type { EventoRegistro, EventoTipo } from "../mocks/registroSim";

const ICONO: Record<EventoTipo, string> = { sello: "🏅", campana: "📣", donacion: "💚", evidencia: "📎", liberacion: "↗" };

export function RegistroStellar({ eventos }: { eventos: EventoRegistro[] }) {
  if (eventos.length === 0) return <p className="muted">Aún no hay registros. Aparecerán aquí a medida que avance la campaña.</p>;
  return (
    <ol className="registro">
      {eventos.map((e) => (
        <li key={e.id} className="evento">
          <span className="icono-ev" aria-hidden="true">{ICONO[e.tipo]}</span>
          <div>
            <strong>{e.titulo}</strong>
            <div className="muted">{e.detalle}</div>
            <div className="huella">
              Huella <code>{e.huella}</code> {e.simulado && <span className="badge alerta">simulado</span>}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
