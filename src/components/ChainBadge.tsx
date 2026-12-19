// Insignia visual para mostrar el estado de blockchain sin usar jerga técnica.
export type ChainKind = "escrow" | "verificado" | "liberado" | "pendiente";

const ETIQUETA: Record<ChainKind, string> = {
  escrow: "🔒 Protegido en escrow",
  verificado: "✔ Verificado en Stellar",
  liberado: "↗ Liberado por hito",
  pendiente: "⏳ Pendiente de evidencia",
};

export function ChainBadge({ kind, texto }: { kind: ChainKind; texto?: string }) {
  return <span className={"chain " + kind} title="Registro verificable en Stellar Testnet">{texto ?? ETIQUETA[kind]}</span>;
}
