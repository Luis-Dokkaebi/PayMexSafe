import { AGENTS, EDGES } from "@/lib/agents/catalog";
import { LAYOUT, LAYOUT_RADIUS } from "@/lib/agents/layout";

/** Vista estática (SVG) de los 137 agentes para la portada. */
export function GraphPreview() {
  const r = LAYOUT_RADIUS + 40;
  return (
    <svg viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`} className="h-full w-full" role="img" aria-label="Grafo de 137 agentes de Pay Mex Safe">
      <g opacity={0.35}>
        {EDGES.map((e, i) => {
          const a = LAYOUT.get(e.from);
          const b = LAYOUT.get(e.to);
          if (!a || !b) return null;
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#38bdf8" strokeWidth={1.8} />;
        })}
      </g>
      {AGENTS.map((a) => {
        const p = LAYOUT.get(a.id);
        if (!p) return null;
        const main = a.slug === "orchestrator";
        return (
          <g key={a.id}>
            <circle cx={p.x} cy={p.y} r={main ? 46 : 17} fill={main ? "#0e7490" : "#0b1424"} stroke={a.color} strokeWidth={main ? 5 : 3.5} />
            {main && <text x={0} y={7} textAnchor="middle" fontSize={20} fill="#e0f2fe" fontWeight={600}>AG-001</text>}
          </g>
        );
      })}
    </svg>
  );
}
