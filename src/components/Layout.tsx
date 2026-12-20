import type { ReactNode } from "react";
import { Logo } from "./Logo";

export const PASOS = ["Fortalecimiento", "Habilitación", "Campaña", "Donación protegida", "Transparencia"];
export type Vista = "inicio" | "recorrido" | "asistente" | "portal";

const TABS: { id: Vista; label: string }[] = [
  { id: "inicio", label: "Inicio" },
  { id: "recorrido", label: "Recorrido de la campaña" },
  { id: "asistente", label: "Asistente de IA" },
  { id: "portal", label: "Portal de solicitudes" },
];

export function Layout({ paso, onPaso, vista, onVista, children }: {
  paso: number; onPaso: (i: number) => void; vista: Vista; onVista: (v: Vista) => void; children: ReactNode;
}) {
  return (
    <>
      <header className="top">
        <Logo size={40} />
        <span className="red-pill">Red: Stellar Testnet</span>
      </header>
      <div className="wrap">
        <nav className="tabs" aria-label="Secciones">
          {TABS.map((t) => (
            <button key={t.id} className={"tab " + (vista === t.id ? "on" : "")} onClick={() => onVista(t.id)}>{t.label}</button>
          ))}
        </nav>
        {vista === "recorrido" && (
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
