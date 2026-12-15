"use client";

import Link from "next/link";
import { useState } from "react";
import { AGENT_BY_ID } from "@/lib/agents/catalog";
import { STATUS_LABEL, type SimState } from "@/lib/sim/engine";
import { clock } from "@/lib/format";
import { EDGE_COLOR, EDGE_LABEL, STATUS_COLOR } from "./statusStyle";

const TABS = ["Ejecución", "Conexiones", "Ficha", "Política"] as const;

export function AgentDetail({ id, state, onSelect, onClose }: { id: string; state: SimState; onSelect: (id: string) => void; onClose: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Ejecución");
  const a = AGENT_BY_ID.get(id);
  if (!a) return null;
  const run = state.agents[id];
  const events = state.events.filter((e) => e.agentId === id);
  return (
    <aside aria-label={`Detalle de ${a.id}`} className="scroll-thin flex h-full flex-col overflow-y-auto rounded-xl border border-white/10 bg-night-900/95 p-4 text-sm text-slate-200 shadow-2xl backdrop-blur">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-xs" style={{ color: a.color }}>{a.id} · Dominio {a.domain}</p>
          <h3 className="mt-0.5 text-base font-semibold text-white">{a.name}</h3>
          <p className="text-xs text-slate-400">{a.domainName}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar detalle" className="rounded px-2 text-slate-400 hover:text-white">✕</button>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLOR[run.status] }} aria-hidden="true" />
        <span className="font-medium">{STATUS_LABEL[run.status]}</span>
        <span className="text-xs text-slate-400">· intento {run.attempts} · {a.kind}</span>
      </div>
      <div role="tablist" aria-label="Secciones del agente" className="mt-3 flex gap-1 border-b border-white/10">
        {TABS.map((t) => (
          <button key={t} role="tab" type="button" aria-selected={tab === t} onClick={() => setTab(t)} className={`px-2 py-1.5 text-xs ${tab === t ? "border-b-2 border-cyan-400 text-white" : "text-slate-400"}`}>
            {t}
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-3" role="tabpanel">
        {tab === "Ejecución" && (
          <>
            <p className="text-slate-300">{a.objective}.</p>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div><dt className="text-slate-500">Inicio</dt><dd>{run.startedAt !== null ? clock(run.startedAt) : "—"}</dd></div>
              <div><dt className="text-slate-500">Fin</dt><dd>{run.finishedAt !== null ? clock(run.finishedAt) : "—"}</dd></div>
              <div><dt className="text-slate-500">Latencia planeada</dt><dd>{state.plannedSeconds[id]} s simulados</dd></div>
              <div><dt className="text-slate-500">Evidencia</dt><dd className="font-mono">{run.evidenceHash ?? "sin evidencia aún"}</dd></div>
            </dl>
            <div className="rounded-lg bg-black/30 p-3">
              <p className="text-xs text-slate-500">Salida</p>
              <p className="mt-1">{run.output?.summary ?? "Sin salida todavía: no puede marcarse completado."}</p>
              {run.output?.warning && <p className="mt-2 text-amber-300">⚠ {run.output.warning}</p>}
            </div>
            <div>
              <p className="text-xs text-slate-500">Historial de esta ejecución</p>
              <ul className="mt-1 space-y-1 font-mono text-[11px] text-slate-400">
                {events.length === 0 && <li>Sin eventos</li>}
                {events.map((e) => (
                  <li key={e.seq}><span className="text-slate-500">{clock(e.t)}</span> {e.type}</li>
                ))}
              </ul>
            </div>
          </>
        )}
        {tab === "Conexiones" && (
          <>
            <p className="text-xs text-slate-500">Depende de ({a.dependencies.length})</p>
            <ul className="space-y-1">
              {a.dependencies.map((d) => (
                <li key={d.id}>
                  <button type="button" onClick={() => onSelect(d.id)} className="flex w-full items-center gap-2 rounded px-1 py-0.5 text-left hover:bg-white/5">
                    <span className="rounded px-1.5 text-[10px]" style={{ background: EDGE_COLOR[d.type], color: "#04121f" }}>{EDGE_LABEL[d.type]}</span>
                    <span className="font-mono text-xs">{d.id}</span> {AGENT_BY_ID.get(d.id)?.name}
                  </button>
                </li>
              ))}
              {a.dependencies.length === 0 && <li className="text-slate-400">Nodo raíz</li>}
            </ul>
            <p className="text-xs text-slate-500">Alimenta a ({a.dependents.length})</p>
            <ul className="space-y-1">
              {a.dependents.map((d) => (
                <li key={d}>
                  <button type="button" onClick={() => onSelect(d)} className="w-full rounded px-1 py-0.5 text-left hover:bg-white/5">
                    <span className="font-mono text-xs">{d}</span> {AGENT_BY_ID.get(d)?.name}
                  </button>
                </li>
              ))}
              {a.dependents.length === 0 && <li className="text-slate-400">Nodo terminal</li>}
            </ul>
          </>
        )}
        {tab === "Ficha" && (
          <dl className="space-y-2 text-xs">
            <div><dt className="text-slate-500">Descripción</dt><dd>{a.description}</dd></div>
            <div><dt className="text-slate-500">Entradas</dt><dd>{a.inputs.map((i) => i.name).join(", ")} ({a.inputs[0]?.format})</dd></div>
            <div><dt className="text-slate-500">Salidas</dt><dd>{a.outputs.map((o) => o.name).join(", ")} ({a.outputs[0]?.format})</dd></div>
            <div><dt className="text-slate-500">Herramientas</dt><dd>{a.tools.join(", ")}</dd></div>
            <div><dt className="text-slate-500">Modelo / LLM</dt><dd>{a.model}</dd></div>
            <div><dt className="text-slate-500">Fuente de datos</dt><dd>{a.dataSource}</dd></div>
            <div><dt className="text-slate-500">Métrica de calidad</dt><dd>{a.qualityMetric}</dd></div>
            <div><dt className="text-slate-500">Contribución a la simulación actuarial</dt><dd>Etapa {a.stage}; sus salidas alimentan {a.dependents.length} agente(s).</dd></div>
          </dl>
        )}
        {tab === "Política" && (
          <div className="space-y-2 text-xs">
            <ul className="list-disc space-y-1 pl-4">{a.policy.map((p) => <li key={p}>{p}</li>)}</ul>
            <p><span className="text-slate-500">Responsable humano:</span> {a.humanOwner}</p>
            <p><span className="text-slate-500">Versión de política:</span> {a.policyVersion} · <span className="text-slate-500">prompt:</span> {a.promptVersion}</p>
            <p className="text-slate-500">Pruebas de aceptación</p>
            <ul className="list-disc space-y-1 pl-4">{a.acceptanceTests.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="text-slate-500">Versiones y rollback</p>
            <ul>{a.history.map((h) => <li key={h.version}>{h.version} · {h.date} · {h.change} · rollback: {h.rollbackTo ?? "n/a"}</li>)}</ul>
          </div>
        )}
      </div>
      <Link href={`/agentes/${a.id}`} className="mt-4 text-xs text-cyan-300 underline">Abrir ficha completa</Link>
    </aside>
  );
}
