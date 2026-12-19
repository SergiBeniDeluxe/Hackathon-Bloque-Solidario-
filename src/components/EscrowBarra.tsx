// Barra del escrow: cuánto entró, cuánto ya se liberó y cuánto sigue protegido.
export function EscrowBarra({ meta, entro, liberado }: { meta: number; entro: number; liberado: number }) {
  const pct = (n: number) => Math.min(100, Math.max(0, (n / Math.max(meta, 1)) * 100));
  const bloqueado = Math.max(0, entro - liberado);
  const fmt = (n: number) => "$" + n.toLocaleString("es-CO");
  return (
    <div className="escrow">
      <div className="barra" role="img" aria-label={`Liberado ${fmt(liberado)} de ${fmt(entro)} recibidos`}>
        <div className="seg liberado" style={{ width: pct(liberado) + "%" }} />
        <div className="seg bloqueado" style={{ width: pct(bloqueado) + "%" }} />
      </div>
      <div className="leyenda">
        <span><i className="punto liberado" /> Liberado: <strong>{fmt(liberado)}</strong></span>
        <span><i className="punto bloqueado" /> Protegido en escrow: <strong>{fmt(bloqueado)}</strong></span>
        <span className="muted">Meta: {fmt(meta)}</span>
      </div>
    </div>
  );
}
