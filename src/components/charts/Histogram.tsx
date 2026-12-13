/** Histograma SVG con marcas verticales (VaR, pérdida esperada). */
export function Histogram({
  bins,
  markers = [],
  label,
}: {
  bins: { from: number; to: number; count: number }[];
  markers?: { at: number; label: string; color: string }[];
  label: string;
}) {
  const W = 600;
  const H = 180;
  const max = Math.max(...bins.map((b) => b.count), 1);
  const lo = bins[0]?.from ?? 0;
  const hi = bins[bins.length - 1]?.to ?? 1;
  const x = (v: number) => ((v - lo) / (hi - lo || 1)) * W;
  // Escala raíz para que la cola sea visible.
  const h = (c: number) => (Math.sqrt(c) / Math.sqrt(max)) * (H - 20);
  return (
    <svg viewBox={`0 0 ${W} ${H + 20}`} className="w-full" role="img" aria-label={label}>
      {bins.map((b, i) => (
        <rect key={i} x={x(b.from) + 1} y={H - h(b.count)} width={Math.max(1, x(b.to) - x(b.from) - 2)} height={h(b.count)} fill="#60a5fa" opacity={0.8} />
      ))}
      <line x1={0} y1={H} x2={W} y2={H} stroke="#cbd5e1" />
      {markers.map((m) => (
        <g key={m.label}>
          <line x1={x(m.at)} y1={10} x2={x(m.at)} y2={H} stroke={m.color} strokeWidth={2} strokeDasharray="4 3" />
          <text x={Math.min(x(m.at) + 4, W - 120)} y={20} fontSize={11} fill={m.color}>{m.label}</text>
        </g>
      ))}
      <text x={0} y={H + 16} fontSize={10} fill="#64748b">{Math.round(lo).toLocaleString("es-MX")}</text>
      <text x={W} y={H + 16} fontSize={10} fill="#64748b" textAnchor="end">{Math.round(hi).toLocaleString("es-MX")} MXN</text>
    </svg>
  );
}
