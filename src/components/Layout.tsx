import type { ReactNode } from "react";
import { Logo } from "./Logo";
import type { Sesion } from "../services/portalClient";

export const PASOS = ["Fortalecimiento", "Habilitación", "Campaña", "Donación protegida", "Transparencia"];
export type Vista = "inicio" | "recorrido" | "asistente" | "portal" | "login";

export function Layout({ paso, onPaso, vista, onVista, sesion, onLogout, onIngresar, children }: {
  paso: number; onPaso: (i: number) => void; vista: Vista; onVista: (v: Vista) => void;
  sesion: Sesion | null; onLogout: () => void; onIngresar: () => void; children: ReactNode;
}) {
  // Inicio es público. Donaciones y asistente se desbloquean al iniciar sesión.
  const tabs: { id: Vista; label: string; bloqueada: boolean }[] = [
    { id: "inicio", label: "Inicio", bloqueada: false },
    { id: "recorrido", label: "Recorrido de la campaña", bloqueada: !sesion },
    { id: "asistente", label: "Asistente de IA", bloqueada: !sesion },
    ...(sesion ? [{ id: "portal" as Vista, label: "Mi espacio", bloqueada: false }] : []),
  ];
  return (
    <>
      <header className="top">
        <Logo size={40} />
        <div className="top-derecha">
          {sesion ? (
            <>
              <span className="sesion-chip">{sesion.rol === "fundacion" ? "Fundación" : "Usuario"}: {sesion.usuario}</span>
              <button className="btn-ingresar" onClick={onLogout}>Cerrar sesión</button>
            </>
          ) : (
            <button className="btn-ingresar" onClick={onIngresar}>Iniciar sesión</button>
          )}
          <span className="red-pill">Red: Stellar Testnet</span>
        </div>
      </header>
      <div className="wrap">
        <nav className="tabs" aria-label="Secciones">
          {tabs.map((t) => (
            <button key={t.id} className={"tab " + (vista === t.id ? "on" : "")} onClick={() => onVista(t.id)}>
              {t.bloqueada ? "🔒 " : ""}{t.label}
            </button>
          ))}
        </nav>
        {vista === "recorrido" && sesion && (
          <nav className="stepper" aria-label="Pasos del recorrido">
            {PASOS.map((p, i) => (
              <button key={p} className={i === paso ? "on" : ""} onClick={() => onPaso(i)}>
                {i + 1}. {p}
              </button>
            ))}
          </nav>
        )}
        {children}
        <p className="pie">RENOVA · Reciclando Sonrisas · Datos de demostración en Stellar Testnet</p>
      </div>
    </>
  );
}
