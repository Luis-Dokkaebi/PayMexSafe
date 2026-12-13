/** Barras horizontales accesibles (SVG + tabla implícita en etiquetas). */
export function Bars({ rows, unit, max }: { rows: { label: string; value: number; color?: string; note?: string }[]; unit: string; max?: number }) {
  const top = max ?? Math.max(...rows.map((r) => Math.abs(r.value)), 1);
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          <div className="flex justify-between gap-2">
            <span>{r.label}</span>
            <span className="font-medium tabular-nums">
              {Math.round(r.value).toLocaleString("es-MX")} {unit}
            </span>
          </div>
          <div className="mt-1 h-2.5 rounded-full bg-slate-100" aria-hidden="true">
            <div className="h-full rounded-full" style={{ width: `${Math.min(100, (Math.abs(r.value) / top) * 100)}%`, background: r.color ?? "#10b981" }} />
          </div>
          {r.note && <p className="mt-0.5 text-xs text-slate-500">{r.note}</p>}
        </li>
      ))}
    </ul>
  );
}
