import type { ReactNode } from "react";
import { Logo } from "./Logo";

export const PASOS = ["Fortalecimiento", "Habilitación", "Campaña", "Donación protegida", "Transparencia"];

export function Layout({ paso, onPaso, children }: { paso: number; onPaso: (i: number) => void; children: ReactNode }) {
  return (
    <>
      <header className="top">
        <Logo size={40} />
      </header>
      <div className="wrap">
        <nav className="stepper" aria-label="Pasos del recorrido">
          {PASOS.map((p, i) => (
            <button key={p} className={i === paso ? "on" : ""} onClick={() => onPaso(i)}>
              {i + 1}. {p}
            </button>
          ))}
        </nav>
        {children}
        <p className="pie">RENOVA · Reciclando Sonrisas · Datos de demostración en Stellar Testnet</p>
      </div>
    </>
  );
}
