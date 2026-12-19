import type { Vista } from "../components/Layout";

// Presentación de la fundación antes de entrar a las donaciones y al análisis con IA.
// Cifras y textos tomados del material de Reciclando Sonrisas (presentación y resumen de impacto).
const CIFRAS = [
  { valor: "9.220", texto: "Beneficios acumulados" },
  { valor: "1.411", texto: "Voluntarios movilizados" },
  { valor: "196", texto: "Estrategias y actividades realizadas" },
  { valor: "20.159", texto: "Kilogramos de residuos gestionados" },
  { valor: "1.905", texto: "Árboles sembrados" },
];

const PILARES = [
  { t: "Diagnóstico", d: "Identificamos capacidades reales, brechas operativas y oportunidades del territorio." },
  { t: "Formación práctica", d: "Desarrollamos competencias con el enfoque “Aprender haciendo”, al ritmo local." },
  { t: "Herramientas", d: "Co-creamos portafolios, proyectos y tableros digitales que los líderes dominan." },
  { t: "Articulación", d: "Organizaciones autónomas, listas para alianzas, financiación y protección de su territorio." },
];

const ODS = ["Educación de calidad", "Ciudades sostenibles", "Consumo responsable", "Acción por el clima", "Alianzas para los objetivos"];

export function Inicio({ onVista }: { onVista: (v: Vista) => void }) {
  return (
    <>
      <section className="hero hero-grande">
        <p className="kicker">Conecta, aprende y actúa</p>
        <h2>Reciclando Sonrisas</h2>
        <p>
          Somos una fundación sin ánimo de lucro del Atlántico. Hace educación ambiental comunitaria, co-crea soluciones sostenibles
          e impulsa iniciativas verdes. Con el programa <strong>RENOVA</strong> acompañamos a organizaciones de base para que crezcan
          y consigan recursos de forma transparente.
        </p>
        <div className="acciones">
          <button className="primary" style={{ background: "#fff", color: "#2e6b57" }} onClick={() => onVista("recorrido")}>
            Ver el recorrido de una campaña
          </button>
          <button className="secundario" style={{ borderColor: "#fff", color: "#fff" }} onClick={() => onVista("asistente")}>
            Probar el asistente de IA
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Nuestro impacto en cifras</h2>
        <div className="cifras">
          {CIFRAS.map((c) => (
            <div key={c.texto} className="cifra">
              <strong>{c.valor}</strong>
              <span className="muted">{c.texto}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>¿Por qué RENOVA?</h2>
        <p>
          Muchas organizaciones comunitarias hacen un trabajo enorme, pero no pasan de tener cámara de comercio y RUT.
          Para crecer necesitan fortalecerse y conseguir recursos, y la fundación necesita demostrar que cada peso donado se ejecutó.
          RENOVA une esas dos cosas.
        </p>
        <div className="pilares">
          {PILARES.map((p) => (
            <div key={p.t} className="pilar">
              <strong>{p.t}</strong>
              <p className="muted">{p.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Así se donan los fondos</h2>
        <ol className="pasos-inicio">
          <li><strong>Fortalecimiento:</strong> la organización completa tres módulos de formación.</li>
          <li><strong>Habilitación:</strong> la fundación otorga el Sello Renova, verificable en Stellar.</li>
          <li><strong>Campaña:</strong> publica meta, presupuesto e hitos, con ayuda de IA.</li>
          <li><strong>Donación protegida:</strong> el dinero queda en escrow y se libera por hitos con evidencia aprobada.</li>
          <li><strong>Transparencia:</strong> cualquiera puede ver cuánto entró, cuánto se liberó y con qué evidencia.</li>
        </ol>
      </section>

      <section className="card">
        <h2>Objetivos de Desarrollo Sostenible</h2>
        <div className="ods">
          {ODS.map((o) => <span key={o} className="chain verificado">{o}</span>)}
        </div>
        <p className="muted">Síguenos en Instagram: @reciclandosonrisas</p>
      </section>
    </>
  );
}
