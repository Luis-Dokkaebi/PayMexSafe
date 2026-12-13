"use client";

import { AGENT_BY_SLUG } from "@/lib/agents/catalog";
import { STAGES } from "@/lib/agents/stages";
import { currentStage, type SimState } from "@/lib/sim/engine";
import { DEMO_CASE } from "@/lib/sim/demo-case";
import { PhoneFrame } from "../phone/PhoneFrame";

function out(state: SimState, slug: string) {
  const id = AGENT_BY_SLUG.get(slug)?.id;
  return id ? state.agents[id].output : null;
}

function Step({ done, active, children }: { done: boolean; active: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${done ? "bg-emerald-500" : active ? "pulse-dot bg-cyan-500" : "bg-slate-300"}`} aria-hidden="true" />
      <span className={done ? "text-slate-700" : active ? "font-medium text-slate-900" : "text-slate-400"}>{children}</span>
    </li>
  );
}

export function PhoneSim({ state, onApprove }: { state: SimState; onApprove: (agentId: string, ok: boolean) => void }) {
  const stage = currentStage(state);
  const screen = STAGES.find((s) => s.n === stage)?.phone ?? "expediente";
  const pending = state.approvals.find((a) => a.status === "pendiente");
  const landed = out(state, "landed_cost");
  const es = out(state, "var_es");
  const ratio = out(state, "hedge_ratio");
  const coh = out(state, "cohomology");
  const report = out(state, "report");
  return (
    <PhoneFrame label="Vista previa de la app Pay Mex en el teléfono">
      <div className="bg-gradient-to-br from-night-900 to-night-700 px-5 pb-5 pt-4 text-white">
        <p className="text-xs text-cyan-300">Pay Mex · {DEMO_CASE.id}</p>
        <p className="mt-1 text-lg font-semibold">Tu importación desde Shenzhen</p>
        <p className="text-xs text-slate-300">Etapa {stage} de 22 · {STAGES[stage - 1]?.name}</p>
        <span className="mt-2 inline-block rounded bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">DEMO · SIMULACIÓN</span>
      </div>
      <div className="space-y-4 p-4">
        {pending ? (
          <div className="rounded-xl border-2 border-violet-300 bg-violet-50 p-4">
            <p className="text-sm font-semibold text-violet-900">Aprobación humana pendiente</p>
            <p className="mt-1 text-xs text-violet-800">{state.agents[pending.agentId].output?.summary}</p>
            <p className="mt-2 text-xs text-violet-800">El grafo está pausado en este punto hasta que una persona autorizada decida.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => onApprove(pending.agentId, true)} className="flex-1 rounded-lg bg-violet-600 py-2 text-sm font-medium text-white">
                Aprobar
              </button>
              <button type="button" onClick={() => onApprove(pending.agentId, false)} className="flex-1 rounded-lg border border-violet-300 py-2 text-sm text-violet-800">
                Rechazar
              </button>
            </div>
          </div>
        ) : null}

        <ol className="space-y-2 rounded-xl border border-slate-200 p-4">
          <Step done={stage > 2} active={screen === "expediente"}>Expediente e identidad</Step>
          <Step done={stage > 5} active={screen === "documentos"}>Documentos y OCR</Step>
          <Step done={stage > 11} active={stage >= 8 && stage <= 11}>Ruta, aduana y costo puesto</Step>
          <Step done={stage > 16} active={screen === "fx" || (stage >= 14 && stage <= 16)}>Tipo de cambio y riesgo</Step>
          <Step done={stage > 18} active={screen === "safe"}>Opciones Pay Mex Safe</Step>
          <Step done={state.done} active={screen === "aprobacion" || screen === "reporte"}>Aprobación y reporte</Step>
        </ol>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-slate-500">Costo puesto (demo)</p>
            <p className="text-sm font-semibold">{landed ? `${Math.round(Number(landed.data.total)).toLocaleString("es-MX")} MXN` : "calculando…"}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-slate-500">ES 99 % sin cobertura</p>
            <p className="text-sm font-semibold">{es ? `${Math.round(Number(es.data.es99)).toLocaleString("es-MX")} MXN` : "pendiente"}</p>
          </div>
        </div>

        {coh && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold">Coherencia de cotizaciones</p>
            <p className="mt-1">{coh.summary}</p>
          </div>
        )}

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-sm font-semibold text-emerald-900">Pay Mex Safe</p>
          <p className="mt-1 text-xs text-emerald-900">
            {ratio ? ratio.summary : "Estamos comparando sin cobertura, forward parcial, forward total y opción indicativa."}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <span className="rounded-lg bg-white p-2 text-center">Proteger mi tipo de cambio</span>
            <span className="rounded-lg bg-white p-2 text-center">Proteger mi mercancía</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-3 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">{report ? "Resultado final (demo)" : "Resultado provisional"}</p>
          <p className="mt-1">
            {report
              ? "Reporte listo con evidencias. Sin póliza emitida y sin cobertura FX contratada: solo análisis."
              : "Las cifras cambian mientras los agentes terminan. Nada se envía a aseguradoras ni contrapartes sin aprobación."}
          </p>
        </div>
      </div>
    </PhoneFrame>
  );
}
