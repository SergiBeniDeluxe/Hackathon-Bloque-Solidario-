import { useState } from "react";
import type { Vista } from "../components/Layout";
import { CountUp } from "../components/CountUp";
import { Reveal } from "../components/Reveal";
import heroImg from "../assets/fotos/hero.jpg";
import manglarImg from "../assets/fotos/manglar.jpg";
import aulasImg from "../assets/fotos/aulas.jpg";
import limpiezaImg from "../assets/fotos/limpieza.jpg";
import grupoImg from "../assets/fotos/grupo.jpg";
import siembraImg from "../assets/fotos/siembra.jpg";
import equipoImg from "../assets/fotos/equipo.jpg";

// Página de inicio: contexto de Reciclando Sonrisas y puerta de entrada a las donaciones.
// Cifras y textos tomados del material de la fundación.
const CIFRAS = [
  { valor: 9220, texto: "Beneficios acumulados" },
  { valor: 1411, texto: "Voluntarios movilizados" },
  { valor: 196, texto: "Estrategias y actividades" },
  { valor: 20159, texto: "Kilogramos de residuos gestionados" },
  { valor: 1905, texto: "Árboles sembrados" },
];

const PILARES = [
  { icono: "🔍", t: "Diagnóstico", d: "Identificamos capacidades reales, brechas y oportunidades del territorio." },
  { icono: "🛠️", t: "Formación práctica", d: "Competencias al ritmo local, con el enfoque “Aprender haciendo”." },
  { icono: "💻", t: "Herramientas", d: "Portafolios, proyectos y tableros digitales que los líderes dominan." },
  { icono: "🤝", t: "Articulación", d: "Organizaciones autónomas, listas para alianzas y financiación." },
];

const GALERIA = [
  { src: aulasImg, alt: "Estudiantes en una charla ambiental", pie: "Educación ambiental en aulas" },
  { src: limpiezaImg, alt: "Voluntarios recogiendo residuos en la calle", pie: "Recolección de residuos" },
  { src: siembraImg, alt: "Voluntaria sembrando un manglar", pie: "Siembra de manglar" },
  { src: grupoImg, alt: "Grupo de voluntarios frente a un mural", pie: "Trabajo comunitario" },
  { src: equipoImg, alt: "Equipo de voluntarios en la playa", pie: "Equipo en terreno" },
];

const PASOS = [
  { t: "Fortalecimiento", d: "La organización completa tres módulos de formación." },
  { t: "Habilitación", d: "La fundación otorga el Sello Renova, verificable en Stellar." },
  { t: "Campaña", d: "Publica meta e hitos, con ayuda de IA." },
  { t: "Donación protegida", d: "El dinero queda en escrow y se libera por hitos con evidencia." },
  { t: "Transparencia", d: "Cualquiera puede ver cuánto entró, se liberó y con qué evidencia." },
];

const ODS = ["Educación de calidad", "Ciudades sostenibles", "Consumo responsable", "Acción por el clima", "Alianzas"];

export function Inicio({ onVista, onPaso }: { onVista: (v: Vista) => void; onPaso: (i: number) => void }) {
  const [slide, setSlide] = useState(0);
  const irDonaciones = () => { onPaso(3); onVista("recorrido"); };
  const irCampana = () => { onPaso(2); onVista("recorrido"); };

  const slides = [
    {
      img: equipoImg,
      kicker: "Más de 10 años en el Atlántico",
      titulo: "Reciclando Sonrisas",
      texto: "Fundación sin ánimo de lucro del Atlántico con más de diez años impulsando educación ambiental, organizaciones comunitarias y donaciones trazables con el programa RENOVA.",
      cta: "Donar a una iniciativa protegida →",
    },
    {
      img: heroImg,
      kicker: "Conecta, aprende y actúa",
      titulo: "Reciclando Sonrisas",
      texto: "Donaciones protegidas y verificables para iniciativas que cuidan el territorio. Cada peso queda en un escrow hasta que hay evidencia.",
      cta: "Donar a una iniciativa protegida →",
    },
  ];
  const actual = slides[slide];

  return (
    <>
      {/* Portada con 2 fotos deslizables */}
      <section className="portada" style={{ backgroundImage: `linear-gradient(120deg, rgba(20,60,46,.92) 20%, rgba(20,60,46,.55) 70%), url(${actual.img})` }}>
        <button
          type="button"
          className="portada-nav prev"
          aria-label="Foto anterior"
          onClick={() => setSlide((slide + slides.length - 1) % slides.length)}
        >
          ‹
        </button>
        <div key={slide} className="portada-texto hero-anim">
          <p className="kicker">{actual.kicker}</p>
          <h1>{actual.titulo}</h1>
          <p className="subtitulo">{actual.texto}</p>
          <div className="acciones">
            <button className="primary cta" onClick={irDonaciones}>{actual.cta}</button>
          </div>
        </div>
        <button
          type="button"
          className="portada-nav next"
          aria-label="Siguiente foto"
          onClick={() => setSlide((slide + 1) % slides.length)}
        >
          ›
        </button>
        <div className="portada-dots" role="tablist" aria-label="Fotos de portada">
          {slides.map((s, i) => (
            <button
              key={s.kicker}
              type="button"
              role="tab"
              aria-selected={slide === i}
              aria-label={`Ver foto ${i + 1}`}
              className={"portada-dot " + (slide === i ? "on" : "")}
              onClick={() => setSlide(i)}
            />
          ))}
        </div>
        <a className="flecha" href="#quienes" aria-label="Seguir leyendo">↓</a>
      </section>

      {/* Quiénes somos */}
      <section id="quienes" className="seccion dos-col">
        <Reveal>
          <h2>Quiénes somos</h2>
          <p>
            Somos una fundación sin ánimo de lucro del Atlántico, con más de diez años trabajando por el ambiente y las comunidades.
            Hacemos educación ambiental comunitaria, co-creamos soluciones sostenibles e impulsamos iniciativas verdes.
          </p>
          <p>
            Con el programa <strong>RENOVA</strong> acompañamos a organizaciones de base para que se fortalezcan, consigan recursos
            y demuestren en qué se usó cada peso.
          </p>
        </Reveal>
        <Reveal delay={150}>
          <img className="foto redonda" src={manglarImg} alt="Recorrido por un manglar" />
        </Reveal>
      </section>

      {/* Cifras */}
      <section className="seccion franja">
        <h2 className="centro">Nuestro impacto en cifras</h2>
        <div className="cifras">
          {CIFRAS.map((c, i) => (
            <Reveal key={c.texto} delay={i * 90}>
              <div className="cifra">
                <strong><CountUp to={c.valor} /></strong>
                <span>{c.texto}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Pilares */}
      <section className="seccion">
        <h2 className="centro">La teoría de cambio de RENOVA</h2>
        <div className="pilares">
          {PILARES.map((p, i) => (
            <Reveal key={p.t} delay={i * 100}>
              <article className="pilar">
                <span className="pilar-icono" aria-hidden="true">{p.icono}</span>
                <strong>{p.t}</strong>
                <p>{p.d}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Galería */}
      <section className="seccion">
        <h2 className="centro">Así se vive la fundación</h2>
        <div className="galeria">
          {GALERIA.map((g, i) => (
            <Reveal key={g.pie} delay={i * 80}>
              <figure>
                <img src={g.src} alt={g.alt} loading="lazy" />
                <figcaption>{g.pie}</figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="seccion">
        <h2 className="centro">Cómo se donan los fondos</h2>
        <ol className="linea">
          {PASOS.map((p, i) => (
            <Reveal key={p.t} delay={i * 120}>
              <li>
                <span className="num">{i + 1}</span>
                <div><strong>{p.t}</strong><p>{p.d}</p></div>
              </li>
            </Reveal>
          ))}
        </ol>
        <div className="ods">
          {ODS.map((o) => <span key={o} className="chain verificado">{o}</span>)}
        </div>
      </section>

      {/* Llamado final */}
      <section className="seccion final">
        <h2 className="centro">¿Qué quieres hacer hoy?</h2>
        <div className="opciones">
          <button className="opcion destacada" onClick={irDonaciones}>
            <span className="opcion-icono">💚</span>
            <strong>Donar a una iniciativa</strong>
            <span>Tu aporte queda protegido en escrow hasta que se aprueba la evidencia.</span>
          </button>
          <button className="opcion" onClick={irCampana}>
            <span className="opcion-icono">📣</span>
            <strong>Lanzar una campaña</strong>
            <span>Publica meta e hitos con ayuda de IA.</span>
          </button>
        </div>
        <p className="muted centro">Síguenos en Instagram: @reciclandosonrisas</p>
      </section>
    </>
  );
}
