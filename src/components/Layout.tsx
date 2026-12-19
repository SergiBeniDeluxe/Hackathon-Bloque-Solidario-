import type { ReactNode } from "react";
import { Logo } from "./Logo";

export const PASOS = ["Fortalecimiento", "Habilitación", "Campaña", "Donación protegida", "Transparencia"];
export type Vista = "recorrido" | "asistente";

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
          <button className={"tab " + (vista === "recorrido" ? "on" : "")} onClick={() => onVista("recorrido")}>Recorrido de la campaña</button>
          <button className={"tab " + (vista === "asistente" ? "on" : "")} onClick={() => onVista("asistente")}>Asistente de IA</button>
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
