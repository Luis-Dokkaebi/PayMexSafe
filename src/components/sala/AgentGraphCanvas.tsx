"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AGENTS, AGENT_BY_ID, EDGES, type EdgeType } from "@/lib/agents/catalog";
import { LAYOUT, LAYOUT_RADIUS } from "@/lib/agents/layout";
import type { SimState } from "@/lib/sim/engine";
import { EDGE_COLOR, STATUS_COLOR } from "./statusStyle";

interface Props {
  state: SimState;
  playing: boolean;
  speed: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  visibleDomains: ReadonlySet<string>;
  visibleEdges: ReadonlySet<EdgeType>;
  statusFilter: string;
}

/** Radio en pantalla: escala con el zoom pero se mantiene legible. */
function nodeRadius(baseScale: number, zoom: number): number {
  return Math.min(18, Math.max(5, NODE_WORLD_R * baseScale * zoom));
}

interface View {
  scale: number;
  x: number;
  y: number;
}

const PULSE_SECONDS = 6;
const NODE_WORLD_R = 17;

export function AgentGraphCanvas({ state, playing, speed, selectedId, onSelect, visibleDomains, visibleEdges, statusFilter }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [hover, setHover] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null);
  const stateRef = useRef(state);
  const wallAtState = useRef(performance.now());

  useEffect(() => {
    stateRef.current = state;
    wallAtState.current = performance.now();
  }, [state]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const baseScale = Math.min(size.w, size.h) / (2 * (LAYOUT_RADIUS + 50));

  const toScreen = useCallback(
    (x: number, y: number) => {
      const s = baseScale * view.scale;
      return { sx: size.w / 2 + view.x + x * s, sy: size.h / 2 + view.y + y * s };
    },
    [baseScale, view, size],
  );

  const visibleNode = useCallback(
    (id: string) => {
      const a = AGENT_BY_ID.get(id);
      if (!a || !visibleDomains.has(a.domain)) return false;
      if (statusFilter === "todos") return true;
      return stateRef.current.agents[id].status === statusFilter;
    },
    [visibleDomains, statusFilter],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.w * dpr;
    canvas.height = size.h * dpr;
    let raf = 0;
    const draw = () => {
      const st = stateRef.current;
      const tDisplay = st.t + (playing && !st.done ? ((performance.now() - wallAtState.current) / 1000) * speed : 0);
      const wall = performance.now() / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      const s = baseScale * view.scale;
      const related = new Set<string>();
      if (selectedId) {
        related.add(selectedId);
        EDGES.forEach((e) => {
          if (e.from === selectedId) related.add(e.to);
          if (e.to === selectedId) related.add(e.from);
        });
      }
      // Aristas
      EDGES.forEach((e) => {
        if (!visibleEdges.has(e.type) || !visibleNode(e.from) || !visibleNode(e.to)) return;
        const a = LAYOUT.get(e.from);
        const b = LAYOUT.get(e.to);
        if (!a || !b) return;
        const p = toScreen(a.x, a.y);
        const q = toScreen(b.x, b.y);
        const focus = selectedId ? e.from === selectedId || e.to === selectedId : false;
        const done = ["completado", "advertencia"].includes(st.agents[e.from].status);
        ctx.strokeStyle = EDGE_COLOR[e.type];
        ctx.globalAlpha = selectedId ? (focus ? 0.95 : 0.06) : done ? 0.38 : 0.13;
        ctx.lineWidth = focus ? 2 : 1;
        ctx.setLineDash(e.type === "control" ? [4, 4] : e.type === "aprobacion" ? [2, 3] : []);
        ctx.beginPath();
        ctx.moveTo(p.sx, p.sy);
        ctx.lineTo(q.sx, q.sy);
        ctx.stroke();
        if (focus) {
          // Punta de flecha (dirección dependencia → dependiente)
          const ang = Math.atan2(q.sy - p.sy, q.sx - p.sx);
          const r = nodeRadius(baseScale, view.scale) + 2;
          const tx = q.sx - Math.cos(ang) * r;
          const ty = q.sy - Math.sin(ang) * r;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(tx - Math.cos(ang - 0.4) * 8, ty - Math.sin(ang - 0.4) * 8);
          ctx.lineTo(tx - Math.cos(ang + 0.4) * 8, ty - Math.sin(ang + 0.4) * 8);
          ctx.closePath();
          ctx.fillStyle = EDGE_COLOR[e.type];
          ctx.fill();
        }
      });
      ctx.setLineDash([]);
      // Pulsos de flujo: cuando un agente termina, su salida viaja a sus dependientes.
      const recent = st.events.filter((ev) => (ev.type === "completado" || ev.type === "advertencia" || ev.type === "aprobado") && tDisplay - ev.t < PULSE_SECONDS && ev.agentId);
      recent.forEach((ev) => {
        const prog = Math.min(1, (tDisplay - ev.t) / PULSE_SECONDS);
        EDGES.forEach((e) => {
          if (e.from !== ev.agentId || !visibleEdges.has(e.type) || !visibleNode(e.to)) return;
          const a = LAYOUT.get(e.from);
          const b = LAYOUT.get(e.to);
          if (!a || !b) return;
          const p = toScreen(a.x + (b.x - a.x) * prog, a.y + (b.y - a.y) * prog);
          ctx.globalAlpha = 1 - prog * 0.6;
          ctx.fillStyle = EDGE_COLOR[e.type];
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        });
      });
      // Nodos
      const r0 = nodeRadius(baseScale, view.scale);
      AGENTS.forEach((a) => {
        if (!visibleNode(a.id)) return;
        const pos = LAYOUT.get(a.id);
        if (!pos) return;
        const { sx, sy } = toScreen(pos.x, pos.y);
        const run = st.agents[a.id];
        const main = a.slug === "orchestrator";
        const r = main ? r0 * 2.4 : r0;
        const dim = selectedId !== null && !related.has(a.id);
        ctx.globalAlpha = dim ? 0.22 : 1;
        if (run.status === "ejecutando" || run.status === "bloqueado_aprobacion") {
          const glow = 0.5 + 0.5 * Math.sin(wall * 5 + sx);
          ctx.fillStyle = STATUS_COLOR[run.status];
          ctx.globalAlpha = (dim ? 0.1 : 0.25) * (0.5 + glow);
          ctx.beginPath();
          ctx.arc(sx, sy, r * 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = dim ? 0.22 : 1;
        }
        ctx.fillStyle = run.status === "pendiente" ? "#0b1424" : STATUS_COLOR[run.status];
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = a.id === selectedId ? 3.5 : 2;
        ctx.strokeStyle = a.id === selectedId ? "#ffffff" : a.color;
        ctx.stroke();
        const showLabel = main || a.id === selectedId || a.id === hover || view.scale >= 2.2;
        if (showLabel) {
          ctx.globalAlpha = dim ? 0.4 : 1;
          ctx.fillStyle = "#e2e8f0";
          ctx.font = `${main ? 600 : 500} ${main ? 12 : 10}px ui-sans-serif, system-ui`;
          ctx.textAlign = "center";
          ctx.fillText(main ? "Orquestador" : a.id, sx, sy + r + 12);
          if (view.scale >= 3.2 || a.id === hover || a.id === selectedId) {
            ctx.fillStyle = "#94a3b8";
            ctx.font = "9px ui-sans-serif, system-ui";
            ctx.fillText(a.name.length > 30 ? `${a.name.slice(0, 29)}…` : a.name, sx, sy + r + 23);
          }
        }
      });
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size, view, baseScale, selectedId, hover, playing, speed, visibleEdges, visibleNode, toScreen]);

  const hit = (clientX: number, clientY: number): string | null => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    let best: string | null = null;
    let bestD = 18 * Math.max(1, view.scale * 0.8);
    AGENTS.forEach((a) => {
      if (!visibleNode(a.id)) return;
      const p = LAYOUT.get(a.id);
      if (!p) return;
      const { sx, sy } = toScreen(p.x, p.y);
      const d = Math.hypot(sx - mx, sy - my);
      if (d < bestD) {
        bestD = d;
        best = a.id;
      }
    });
    return best;
  };

  const zoomAt = (factor: number, cx = size.w / 2, cy = size.h / 2) => {
    setView((v) => {
      const scale = Math.min(6, Math.max(0.6, v.scale * factor));
      const k = scale / v.scale;
      return { scale, x: (v.x - (cx - size.w / 2)) * k + (cx - size.w / 2), y: (v.y - (cy - size.h / 2)) * k + (cy - size.h / 2) };
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - rect.left, e.clientY - rect.top);
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  });

  return (
    <div ref={wrapRef} className="relative h-full w-full">
      <canvas
        ref={canvasRef}
        style={{ width: size.w, height: size.h, cursor: hover ? "pointer" : drag.current ? "grabbing" : "grab", touchAction: "none" }}
        tabIndex={0}
        role="img"
        aria-label={`Grafo interactivo de ${AGENTS.length} agentes. Use la lista de búsqueda para seleccionar un agente con teclado; + y − para zoom; 0 para vista general.`}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false };
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current) {
            const dx = e.clientX - drag.current.x;
            const dy = e.clientY - drag.current.y;
            if (Math.abs(dx) + Math.abs(dy) > 3) drag.current.moved = true;
            const start = drag.current;
            setView((v) => ({ ...v, x: start.vx + dx, y: start.vy + dy }));
          } else {
            setHover(hit(e.clientX, e.clientY));
          }
        }}
        onPointerUp={(e) => {
          const moved = drag.current?.moved;
          drag.current = null;
          if (!moved) onSelect(hit(e.clientX, e.clientY));
        }}
        onKeyDown={(e) => {
          if (e.key === "+" || e.key === "=") zoomAt(1.2);
          else if (e.key === "-") zoomAt(1 / 1.2);
          else if (e.key === "0") setView({ scale: 1, x: 0, y: 0 });
          else if (e.key === "Escape") onSelect(null);
        }}
      />
      <div className="absolute bottom-3 left-3 flex gap-1">
        {[
          ["+", "Acercar", () => zoomAt(1.25)],
          ["−", "Alejar", () => zoomAt(1 / 1.25)],
          ["◎", "Vista general de los 137", () => setView({ scale: 1, x: 0, y: 0 })],
        ].map(([label, title, fn]) => (
          <button
            key={title as string}
            type="button"
            title={title as string}
            aria-label={title as string}
            onClick={fn as () => void}
            className="h-8 w-8 rounded-md border border-white/15 bg-night-900/90 text-slate-200 hover:bg-night-700"
          >
            {label as string}
          </button>
        ))}
      </div>
    </div>
  );
}
