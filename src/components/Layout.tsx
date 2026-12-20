import type { ReactNode } from "react";
import { Logo } from "./Logo";
import type { Sesion } from "../services/portalClient";

export const PASOS = ["Fortalecimiento", "Habilitación", "Campaña", "Donaciones", "Transparencia"];
export type Vista = "inicio" | "recorrido" | "asistente" | "portal" | "login";

export function Layout({ paso, onPaso, vista, onVista, sesion, onLogout, onIngresar, children }: {
  paso: number; onPaso: (i: number) => void; vista: Vista; onVista: (v: Vista) => void;
  sesion: Sesion | null; onLogout: () => void; onIngresar: () => void; children: ReactNode;
}) {
  const esFundacion = sesion?.rol === "fundacion";
  // Sin sesión solo se ve Inicio. Con sesión, Fundación ve todo; Usuario ve su espacio y transparencia/donación.
  const tabs: { id: Vista; label: string }[] = [
    { id: "inicio", label: "Inicio" },
    ...(sesion ? [
      ...(!esFundacion ? [{ id: "recorrido" as Vista, label: "Recorrido de la campaña" }] : []),
      { id: "portal" as Vista, label: esFundacion ? "Panel Fundación" : "Mi espacio" },
    ] : []),
  ];

  return (
    <>
      <header className="top">
        <div className="top-izquierda">
          <button type="button" className="logo-btn" onClick={() => onVista("inicio")} aria-label="Ir al inicio">
            <Logo size={40} />
          </button>
          {sesion && (
            <nav className="tabs" aria-label="Secciones">
              {tabs.map((t) => (
                <button key={t.id} className={"tab " + (vista === t.id ? "on" : "")} onClick={() => onVista(t.id)}>
                  {t.label}
                </button>
              ))}
            </nav>
          )}
        </div>
        <div className="top-derecha">
          {sesion ? (
            <>
              <span className="sesion-chip">{esFundacion ? "Fundación (Admin)" : "Usuario"}: {sesion.usuario}</span>
              <button className="btn-ingresar" onClick={onLogout}>Cerrar sesión</button>
            </>
          ) : (
            <button className="btn-ingresar" onClick={onIngresar}>Iniciar sesión</button>
          )}
          <span className="red-pill" title="Entorno de pruebas de blockchain Stellar (sin dinero real)">Red: Stellar Testnet</span>
        </div>
      </header>
      {vista !== "login" && <div className="header-cenefa" aria-hidden="true" />}
      <div className={vista === "login" ? "wrap-login" : "wrap"}>
        {vista === "recorrido" && sesion && !esFundacion && (
          <nav className="stepper" aria-label="Pasos del recorrido">
            {PASOS.map((p, idx) => (
              <button key={p} className={idx === paso ? "on" : ""} onClick={() => onPaso(idx)}>
                {idx + 1}. {p}
              </button>
            ))}
          </nav>
        )}
        {children}
      </div>
      <footer className="footer-contactanos">
        <div className="contactanos-tarjeta">
          <svg className="contactanos-onda-top" viewBox="0 0 1200 110" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,0 L1200,0 L1200,82 Q880,125 560,54 Q260,-10 0,92 Z" fill="#235443" />
          </svg>

          <div className="contactanos-centro">
            <div className="contactanos-logo">
              <Logo size={46} />
            </div>

            <div className="contactanos-info">
              <h2>CONTACTANOS</h2>
              <a className="contactanos-wa" href="https://wa.me/573157189059" target="_blank" rel="noreferrer">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.7-5A8.5 8.5 0 1 1 21 11.5Z" />
                  <path d="M9.5 8.8c.2-.4.4-.4.6-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4 0 .6l-.4.5c.4.8 1.1 1.5 1.9 1.9l.5-.4c.2-.1.4-.1.6 0l1.6.7c.3.1.4.3.4.5v.5c0 .2 0 .4-.4.6-.5.3-1.4.5-2.6 0-1.6-.6-3.3-2.3-3.9-3.9-.5-1.2-.3-2.1 0-2.6Z" fill="currentColor" stroke="none" />
                </svg>
                <span>3157189059</span>
              </a>
              <div className="contactanos-redes" aria-label="Redes sociales">
                <span title="Instagram @reciclandosonrisas">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </span>
                <span className="tiktok-badge" title="TikTok @reciclandosonrisas">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M16.5 3c.4 2.1 1.8 3.6 3.8 4v3a7.2 7.2 0 0 1-3.8-1.1v5.8a5.7 5.7 0 1 1-5.7-5.7c.4 0 .8 0 1.2.1v3a2.8 2.8 0 1 0 1.7 2.6V3h2.8Z" />
                  </svg>
                </span>
                <span title="Facebook @reciclandosonrisas">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2a10 10 0 0 0-1.6 19.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.2c-1.2 0-1.6.8-1.6 1.5V12h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 12 2Z" />
                  </svg>
                </span>
                <span className="contactanos-handle">@reciclandosonrisas</span>
              </div>
              <p className="contactanos-mail">Email: info@reciclandosonrisas</p>
              <p className="contactanos-mail"><a href="mailto:reciclandodospto@gmail.com">reciclandodospto@gmail.com</a></p>
            </div>
          </div>

          <svg className="contactanos-onda-bot" viewBox="0 0 1200 105" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,24 Q340,108 720,62 Q990,26 1200,0 L1200,105 L0,105 Z" fill="#bfe3d1" />
          </svg>
        </div>
        <div className="footer-base">
          <span>RENOVA · Fundación Reciclando Sonrisas</span>
          <span>Reto Renova · Bloque Solidario · Datos de demostración</span>
        </div>
      </footer>
    </>
  );
}
