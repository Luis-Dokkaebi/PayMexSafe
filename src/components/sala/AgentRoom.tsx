"use client";

import { useMemo, useState } from "react";
import { AGENTS, DOMAIN_SUMMARY, type EdgeType } from "@/lib/agents/catalog";
import { STAGES } from "@/lib/agents/stages";
import { counters, currentStage, STATUS_LABEL, type AgentStatus } from "@/lib/sim/engine";
import { clock } from "@/lib/format";
import { AgentGraphCanvas } from "./AgentGraphCanvas";
import { AgentDetail } from "./AgentDetail";
import { PhoneSim } from "./PhoneSim";
import { download, reportMarkdown } from "./report";
import { EDGE_COLOR, EDGE_LABEL, STATUS_COLOR } from "./statusStyle";
import { newRunId, SPEEDS, useSimulation } from "./useSimulation";

const ALL_EDGES = Object.keys(EDGE_LABEL) as EdgeType[];

function Counter({ label, value, color }: { label: string; value: number | string; color?: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-night-900/70 px-3 py-2">
      <p className="text-[11px] text-slate-400">{label}</p>
      <p className="text-lg font-semibold tabular-nums" style={color ? { color } : undefined}>{value}</p>
    </div>
  );
}

export function AgentRoom() {
  const sim = useSimulation();
  const { state } = sim;
  const [selected, setSelected] = useState<string | null>(null);
  const [domains, setDomains] = useState<Set<string>>(() => new Set(DOMAIN_SUMMARY.map((d) => d.code)));
  const [edges, setEdges] = useState<Set<EdgeType>>(() => new Set(ALL_EDGES));
  const [statusFilter, setStatusFilter] = useState("todos");
  const [runInput, setRunInput] = useState("");
  const [logFilter, setLogFilter] = useState("todos");
  const c = counters(state);
  const stage = currentStage(state);
  const accelerated = sim.speed > 1;
  const modeLabel = state.done ? "REPRODUCCIÓN" : "SIMULACIÓN";
  const eta = sim.planned !== null ? Math.max(0, sim.planned - (state.t - sim.humanWait)) : null;

  const stageProgress = useMemo(
    () =>
      STAGES.map((s) => {
        const members = AGENTS.filter((a) => a.stage === s.n);
        const done = members.filter((a) => ["completado", "advertencia"].includes(state.agents[a.id].status)).length;
        return { ...s, total: members.length, done };
      }),
    [state.agents],
  );

  const log = useMemo(() => {
    const list = logFilter === "todos" ? state.events : state.events.filter((e) => e.type === logFilter);
    return list.slice(-80).reverse();
  }, [state.events, logFilter]);

  const toggle = <T,>(set: Set<T>, v: T): Set<T> => {
    const next = new Set(set);
    if (next.has(v)) next.delete(v);
    else next.add(v);
    return next;
  };

  return (
    <div className="grid-glow min-h-screen bg-night-950 text-slate-100">
      <div className="mx-auto max-w-[1600px] px-4 py-4">
        {/* Encabezado y modo */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Sala de los 137 agentes</h1>
            <p className="text-xs text-slate-400">
              Ejecución <span className="font-mono text-slate-200">{state.runId}</span> · semilla <span className="font-mono">{state.seed}</span> · expediente demo
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-amber-400/15 px-2 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30">{modeLabel}</span>
            {accelerated && <span className="rounded-md bg-cyan-400/15 px-2 py-1 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-400/30">REPRODUCCIÓN ACELERADA {sim.speed}x</span>}
            <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-slate-300">Sin LLM · tareas deterministas y cuantitativas</span>
          </div>
        </div>

        {/* Contadores */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-10">
          <Counter label="Registrados" value={c.registered} />
          <Counter label="Activos" value={c.active} color={STATUS_COLOR.ejecutando} />
          <Counter label="Completados" value={c.completed} color={STATUS_COLOR.completado} />
          <Counter label="En cola" value={c.waiting} />
          <Counter label="Pendientes" value={c.pending} />
          <Counter label="Bloqueados" value={c.blocked} color={STATUS_COLOR.bloqueado_aprobacion} />
          <Counter label="Con error" value={c.errors} color={STATUS_COLOR.error} />
          <Counter label="Advertencias" value={c.warnings} color={STATUS_COLOR.advertencia} />
          <Counter label="Evidencias" value={c.evidence} />
          <Counter label="Tiempo" value={clock(state.t)} />
        </div>

        {/* Controles */}
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-night-900/70 p-2 text-sm">
          <button type="button" onClick={() => sim.setPlaying(!sim.playing)} disabled={state.done} className="rounded-md bg-emerald-500 px-3 py-1.5 font-medium text-night-950 disabled:opacity-40">
            {sim.playing ? "Pausar" : state.t === 0 ? "Iniciar" : "Reanudar"}
          </button>
          <button type="button" onClick={sim.stepOnce} disabled={state.done} className="rounded-md border border-white/15 px-3 py-1.5 disabled:opacity-40">Paso a paso</button>
          <button type="button" onClick={() => sim.start(state.runId, state.seed)} className="rounded-md border border-white/15 px-3 py-1.5">Reiniciar</button>
          <label className="flex items-center gap-1 text-xs text-slate-400">
            Velocidad
            <select value={sim.speed} onChange={(e) => sim.setSpeed(Number(e.target.value))} className="rounded-md border border-white/15 bg-night-800 px-2 py-1 text-slate-100">
              {SPEEDS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <form
            className="flex items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              const id = runInput.trim().toUpperCase();
              if (/^RUN-[A-Z0-9-]{3,40}$/.test(id)) sim.start(id);
            }}
          >
            <label htmlFor="run-id" className="text-xs text-slate-400">Reproducir ID</label>
            <input id="run-id" value={runInput} onChange={(e) => setRunInput(e.target.value)} placeholder="RUN-…" className="w-40 rounded-md border border-white/15 bg-night-800 px-2 py-1 font-mono text-xs" />
            <button type="submit" className="rounded-md border border-white/15 px-2 py-1 text-xs">Cargar</button>
          </form>
          <button type="button" onClick={() => sim.start(newRunId())} className="rounded-md border border-white/15 px-3 py-1.5">Nueva ejecución</button>
          {sim.savedCheckpoint && sim.savedCheckpoint.runId !== state.runId && (
            <button type="button" onClick={sim.resumeSaved} className="rounded-md border border-cyan-400/40 px-3 py-1.5 text-cyan-300">
              Reanudar {sim.savedCheckpoint.runId} desde checkpoint
            </button>
          )}
          <span className="ml-auto flex gap-2">
            <button type="button" onClick={() => download(`${state.runId}.md`, reportMarkdown(state), "text/markdown")} className="rounded-md border border-white/15 px-3 py-1.5">Descargar reporte</button>
            <button type="button" onClick={() => download(`${state.runId}.json`, JSON.stringify(state, null, 2), "application/json")} className="rounded-md border border-white/15 px-3 py-1.5">Logs JSON</button>
          </span>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_360px]">
          {/* Grafo */}
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label htmlFor="agent-search" className="text-slate-400">Agente</label>
              <select id="agent-search" value={selected ?? ""} onChange={(e) => setSelected(e.target.value || null)} className="max-w-72 rounded-md border border-white/15 bg-night-800 px-2 py-1">
                <option value="">— seleccionar (teclado) —</option>
                {AGENTS.map((a) => <option key={a.id} value={a.id}>{a.id} · {a.name}</option>)}
              </select>
              <label htmlFor="status-filter" className="text-slate-400">Estado</label>
              <select id="status-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-md border border-white/15 bg-night-800 px-2 py-1">
                <option value="todos">Todos</option>
                {(Object.keys(STATUS_LABEL) as AgentStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            </div>
            <fieldset className="flex flex-wrap gap-1 text-[11px]">
              <legend className="sr-only">Filtrar por dominio</legend>
              {DOMAIN_SUMMARY.map((d) => (
                <button
                  key={d.code}
                  type="button"
                  aria-pressed={domains.has(d.code)}
                  onClick={() => setDomains((s) => toggle(s, d.code))}
                  title={d.name}
                  className={`rounded-full border px-2 py-0.5 ${domains.has(d.code) ? "border-white/20 bg-white/5" : "border-white/5 opacity-40"}`}
                >
                  <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: d.color }} aria-hidden="true" />
                  {d.code} · {d.count}
                </button>
              ))}
              <span className="mx-1 text-slate-600">|</span>
              {ALL_EDGES.map((t) => (
                <button key={t} type="button" aria-pressed={edges.has(t)} onClick={() => setEdges((s) => toggle(s, t))} className={`rounded-full border px-2 py-0.5 ${edges.has(t) ? "border-white/20" : "border-white/5 opacity-40"}`}>
                  <span className="mr-1 inline-block h-0.5 w-3 align-middle" style={{ background: EDGE_COLOR[t] }} aria-hidden="true" />
                  {EDGE_LABEL[t]}
                </button>
              ))}
            </fieldset>
            <div className="relative h-[460px] overflow-hidden rounded-2xl border border-white/10 bg-night-950/60 md:h-[620px]">
              <AgentGraphCanvas
                state={state}
                playing={sim.playing}
                speed={sim.speed}
                selectedId={selected}
                onSelect={setSelected}
                visibleDomains={domains}
                visibleEdges={edges}
                statusFilter={statusFilter}
              />
              {selected && (
                <div className="absolute bottom-3 right-3 top-12 w-[min(360px,calc(100%-24px))]">
                  <AgentDetail id={selected} state={state} onSelect={setSelected} onClose={() => setSelected(null)} />
                </div>
              )}
              <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2 text-[10px] text-slate-300">
                {(Object.keys(STATUS_COLOR) as AgentStatus[]).map((s) => (
                  <span key={s} className="flex items-center gap-1 rounded bg-night-950/80 px-1.5 py-0.5">
                    <span className="h-2 w-2 rounded-full ring-1 ring-white/20" style={{ background: STATUS_COLOR[s] }} aria-hidden="true" />
                    {STATUS_LABEL[s]}
                  </span>
                ))}
              </div>
            </div>

            {/* Timeline por etapa */}
            <div className="rounded-xl border border-white/10 bg-night-900/70 p-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Etapa actual: <strong className="text-slate-100">{stage}. {STAGES[stage - 1]?.name}</strong></span>
                <span>
                  {eta !== null && !state.done ? `ETA de máquina ≈ ${clock(eta)} (excluye espera de aprobación humana)` : state.done ? "Terminada" : "Calculando ETA…"}
                </span>
              </div>
              <ol className="mt-2 grid grid-cols-11 gap-1 md:grid-cols-22" style={{ gridTemplateColumns: "repeat(22, minmax(0, 1fr))" }}>
                {stageProgress.map((s) => (
                  <li key={s.n} title={`${s.n}. ${s.name}: ${s.done}/${s.total}${s.newDesign ? " (diseño nuevo)" : ""}`}>
                    <div className="h-2 overflow-hidden rounded bg-white/10">
                      <div className="h-full bg-emerald-400 transition-all" style={{ width: `${(s.done / s.total) * 100}%` }} />
                    </div>
                    <p className={`mt-1 text-center text-[10px] ${s.n === stage ? "text-cyan-300" : "text-slate-500"}`}>{s.n}</p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Bitácora */}
            <div className="rounded-xl border border-white/10 bg-night-900/70 p-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Bitácora de eventos</h2>
                <select aria-label="Filtrar bitácora" value={logFilter} onChange={(e) => setLogFilter(e.target.value)} className="rounded-md border border-white/15 bg-night-800 px-2 py-1 text-xs">
                  {["todos", "inicio", "completado", "advertencia", "error", "reintento", "aprobacion_solicitada", "aprobado", "checkpoint"].map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <ul className="scroll-thin mt-2 h-56 space-y-1 overflow-y-auto font-mono text-[11px]" aria-live="polite">
                {log.map((e) => (
                  <li key={e.seq} className="flex gap-2">
                    <span className="text-slate-500">{clock(e.t)}</span>
                    <span className={e.type === "advertencia" ? "text-amber-300" : e.type === "error" ? "text-rose-400" : e.type.startsWith("aproba") ? "text-violet-300" : e.type === "completado" ? "text-emerald-300" : "text-slate-300"}>
                      {e.agentId ?? "SYS"}
                    </span>
                    <button type="button" className="truncate text-left text-slate-300 hover:text-white" onClick={() => e.agentId && setSelected(e.agentId)}>{e.message}</button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Teléfono y resultados */}
          <div className="space-y-4">
            <PhoneSim state={state} onApprove={sim.approve} />
            <div className="rounded-xl border border-white/10 bg-night-900/70 p-3 text-xs">
              <h2 className="text-sm font-semibold">Historial de ejecuciones</h2>
              <ul className="mt-2 space-y-1">
                {sim.history.length === 0 && <li className="text-slate-400">Aún no hay ejecuciones guardadas en este navegador.</li>}
                {sim.history.map((h) => (
                  <li key={h.runId} className="flex items-center justify-between gap-2">
                    <button type="button" className="font-mono text-cyan-300 hover:underline" onClick={() => sim.start(h.runId, h.seed)}>{h.runId}</button>
                    <span className="text-slate-400">{h.completed}/137 · {clock(h.simSeconds)} {h.done ? "✓" : ""}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-slate-500">En demo el historial vive en tu navegador. Con Supabase conectado se guarda en agent_runs/agent_events.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
