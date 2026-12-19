// Simulación del asistente de IA. Reglas deterministas que imitan la revisión de un modelo.
import type { DonationRequest, Invoice } from "./assistantData";

export type Status = "ok" | "warn" | "bad";
export interface Check { label: string; status: Status; detail: string }
export interface Analysis { checks: Check[]; recommendation: "aprobar" | "revisar"; resumen: string; score: number }

export const fmt = (n: number) => "$" + n.toLocaleString("es-CO");

const PII = [/[\w.+-]+@[\w-]+\.[\w.]+/, /\b3\d{9}\b/, /\b(cc|cédula|cedula)\b[\s.:#-]*\d{6,11}/i];
const hasPII = (t: string) => PII.some((r) => r.test(t));

export function analyzeInvoice(inv: Invoice, disponibleCOP: number): Analysis {
  const subtotal = inv.items.reduce((a, i) => a + i.cantidad * i.valorUnitario, 0);
  const ivaEsperado = Math.round(subtotal * 0.19);
  const totalCalc = subtotal + inv.iva;
  const checks: Check[] = [
    {
      label: "Total coincide con ítems + IVA",
      status: totalCalc === inv.totalDeclarado ? "ok" : "bad",
      detail: totalCalc === inv.totalDeclarado
        ? `Total ${fmt(totalCalc)}.`
        : `La factura dice ${fmt(inv.totalDeclarado)}, pero los ítems suman ${fmt(totalCalc)}.`,
    },
    {
      label: "IVA correcto (19 %)",
      status: inv.iva === 0 || Math.abs(inv.iva - ivaEsperado) <= 1 ? "ok" : "bad",
      detail: inv.iva === 0
        ? "Sin IVA. Confirmar si el proveedor no es responsable."
        : `IVA declarado ${fmt(inv.iva)}; esperado ${fmt(ivaEsperado)}.`,
    },
    {
      label: "Cabe en el presupuesto del hito",
      status: inv.totalDeclarado <= disponibleCOP ? "ok" : "bad",
      detail: `Disponible en el hito: ${fmt(disponibleCOP)}.`,
    },
    {
      label: "Fecha dentro de la campaña",
      status: inv.fecha >= "2026-12-01" ? "ok" : "warn",
      detail: `Factura del ${inv.fecha}. La campaña inicia el 1 de diciembre de 2026.`,
    },
    {
      label: "NIT del proveedor válido",
      status: /^\d{3}\.\d{3}\.\d{3}-\d$/.test(inv.nit) ? "ok" : "bad",
      detail: `NIT ${inv.nit}.`,
    },
    {
      label: "Sin datos personales en el concepto",
      status: hasPII(inv.concepto) ? "bad" : "ok",
      detail: hasPII(inv.concepto) ? "Se detectó un dato personal. Quitarlo antes de guardar." : "No se detectaron datos personales.",
    },
  ];
  return finish(checks, `${inv.proveedor} factura ${fmt(inv.totalDeclarado)} por "${inv.concepto}".`);
}

export function analyzeRequest(req: DonationRequest): Analysis {
  const checks: Check[] = [
    {
      label: "Descripción clara",
      status: req.descripcion.length >= 80 ? "ok" : "warn",
      detail: req.descripcion.length >= 80 ? "Explica qué se hará." : "Describe mejor qué se comprará y para quién (mínimo 80 caracteres).",
    },
    {
      label: "Monto razonable",
      status: req.montoCOP <= 2_000_000 ? "ok" : "warn",
      detail: `Solicita ${fmt(req.montoCOP)}.`,
    },
    {
      label: "Fecha límite vigente",
      status: req.fechaLimite >= "2026-12-19" ? "ok" : "bad",
      detail: req.fechaLimite >= "2026-12-19" ? `Vence el ${req.fechaLimite}.` : `La fecha límite (${req.fechaLimite}) ya pasó.`,
    },
    {
      label: "Sin datos personales",
      status: hasPII(req.descripcion) ? "bad" : "ok",
      detail: hasPII(req.descripcion) ? "Se detectó un dato personal en la descripción." : "No se detectaron datos personales.",
    },
  ];
  return finish(checks, `${req.organizacion} pide ${fmt(req.montoCOP)} para "${req.iniciativa}" (${req.categoria}).`);
}

// Convierte texto libre en una solicitud borrador (simulado).
export function draftRequest(texto: string): Omit<DonationRequest, "id" | "organizacion" | "fechaLimite"> {
  const limpio = texto.trim();
  const primera = limpio.split(/[.\n]/)[0] || "Nueva iniciativa";
  const monto = limpio.match(/\d{1,3}(?:[.,]\d{3})+|\d{5,}/);
  const montoCOP = monto ? Number(monto[0].replace(/[.,]/g, "")) : 500000;
  const t = limpio.toLowerCase();
  const categoria = /huerta|compost|árbol|arbol|bosque|agua|residuo/.test(t)
    ? "Medio ambiente"
    : /taller|niños|niñas|capacit|educaci/.test(t)
      ? "Educación"
      : /tambor|danza|música|musica|arte|teatro/.test(t)
        ? "Cultura"
        : "Comunidad";
  return { iniciativa: primera.slice(0, 70), categoria, descripcion: limpio, montoCOP };
}

function finish(checks: Check[], resumenBase: string): Analysis {
  const bad = checks.filter((c) => c.status === "bad").length;
  const warn = checks.filter((c) => c.status === "warn").length;
  const ok = checks.filter((c) => c.status === "ok").length;
  return {
    checks,
    recommendation: bad === 0 && warn === 0 ? "aprobar" : "revisar",
    resumen: resumenBase + (bad > 0 ? " Hay diferencias que conviene revisar antes de aprobar." : warn > 0 ? " Hay puntos por aclarar." : " Todo coincide: lista para aprobar."),
    score: Math.round((ok / checks.length) * 100),
  };
}
