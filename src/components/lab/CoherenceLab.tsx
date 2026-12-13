"use client";

import { useMemo, useState } from "react";
import { Badge, inputCls } from "@/components/ui";
import { num, pct } from "@/lib/format";
import { analyzeCoherence, glueCovariances, gluedRate, type Quote } from "@/lib/math/sheaf";
import { DEMO_CASE } from "@/lib/sim/demo-case";

export function CoherenceLab() {
  const [quotes, setQuotes] = useState<Quote[]>(() => DEMO_CASE.quotes.map((q) => ({ ...q })));
  const [tolerance, setTolerance] = useState(5);
  const result = useMemo(() => {
    try {
      return { ok: true as const, coh: analyzeCoherence(quotes, "MXN", tolerance) };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Error" };
    }
  }, [quotes, tolerance]);
  const glue = useMemo(() => glueCovariances(DEMO_CASE.localSections), []);

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 p-5">
          <h3 className="font-semibold">Cotizaciones (1-cocadena ω)</h3>
          <p className="mt-1 text-xs text-slate-500">Edita un tipo para ver cómo cambia la obstrucción. Datos sintéticos.</p>
          <table className="mt-3 w-full text-sm">
            <thead className="text-xs text-slate-500"><tr><th className="text-left">Par</th><th className="text-left">Tipo</th><th className="text-right">Residuo</th></tr></thead>
            <tbody>
              {quotes.map((q, i) => (
                <tr key={`${q.base}${q.quote}`} className="border-t border-slate-100">
                  <td className="py-1.5 font-mono">{q.base}/{q.quote}</td>
                  <td>
                    <input
                      aria-label={`Tipo ${q.base}/${q.quote}`}
                      className={`${inputCls} w-28 py-1`}
                      type="number"
                      step="0.0001"
                      value={q.rate}
                      onChange={(e) => {
                        const rate = Number(e.target.value);
                        setQuotes((qs) => qs.map((x, j) => (j === i ? { ...x, rate } : x)));
                      }}
                    />
                  </td>
                  <td className="text-right tabular-nums">{result.ok ? `${num(result.coh.residualsBps[i].bps, 1)} pb` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <label className="mt-3 flex items-center gap-2 text-sm">
            Tolerancia (pb)
            <input className={`${inputCls} w-20 py-1`} type="number" min={0} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} />
          </label>
          <button type="button" className="mt-3 text-sm text-emerald-700 underline" onClick={() => setQuotes(DEMO_CASE.quotes.map((q) => ({ ...q })))}>Restaurar demo</button>
        </div>
        <div className="rounded-2xl border border-slate-200 p-5">
          {result.ok ? (
            <>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">Clase de obstrucción [ω] ∈ H¹</h3>
                <Badge tone={result.coh.coherent ? "emerald" : "amber"}>{result.coh.coherent ? "Coherente" : "Inconsistente"}</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                dim H¹ = E − V + 1 = <strong>{result.coh.h1Dimension}</strong> ciclos independientes. Norma de la parte no exacta:{" "}
                <strong>{num(result.coh.obstructionBps, 2)} pb</strong>.
              </p>
              <ul className="mt-3 space-y-1 text-sm">
                {result.coh.cycles.map((c) => (
                  <li key={c.cycle.join()} className="flex justify-between">
                    <span className="font-mono">{c.cycle.join(" → ")} → {c.cycle[0]}</span>
                    <span className={Math.abs(c.bps) > tolerance ? "font-semibold text-amber-700" : "text-emerald-700"}>{num(c.bps, 2)} pb</span>
                  </li>
                ))}
              </ul>
              <h4 className="mt-4 text-sm font-semibold">Sección global (tipos coherentes vs MXN)</h4>
              <ul className="mt-1 grid grid-cols-3 gap-2 text-sm">
                {(["USD", "CNY", "HKD"] as const).map((c) => (
                  <li key={c} className="rounded-lg bg-slate-50 p-2"><span className="text-xs text-slate-500">{c}/MXN</span><br /><span className="font-semibold tabular-nums">{num(gluedRate(result.coh, c, "MXN"), 4)}</span></li>
                ))}
              </ul>
            </>
          ) : (
            <p role="alert" className="text-rose-700">{result.error}</p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 p-5">
        <h3 className="font-semibold">Condición de pegado de covarianzas por corredor</h3>
        <div className="mt-3 grid gap-6 lg:grid-cols-2">
          <ul className="space-y-2 text-sm">
            {glue.overlaps.map((o) => (
              <li key={`${o.a}-${o.b}`} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span>{o.a} ∩ {o.b} sobre {o.factors.join(", ")}</span>
                <span className={o.relativeDiscrepancy > 0.03 ? "font-semibold text-amber-700" : "text-emerald-700"}>{pct(o.relativeDiscrepancy)}</span>
              </li>
            ))}
            <li className="text-xs text-slate-500">
              Obstrucción máxima {pct(glue.obstruction)}. Pares sin sección local: {glue.uncoveredPairs.map((p) => p.join("–")).join(", ") || "ninguno"} — no se
              asume independencia en exposiciones reales: se requiere estimarlos.
            </li>
          </ul>
          <table className="text-sm">
            <caption className="text-left text-xs text-slate-500">Covarianza anual pegada (proyección PSD {glue.psdAdjusted ? "aplicada" : "no requerida"})</caption>
            <thead><tr><th />{glue.factors.map((f) => <th key={f} className="px-2 text-right font-mono">{f}</th>)}</tr></thead>
            <tbody>
              {glue.cov.map((row, i) => (
                <tr key={glue.factors[i]}>
                  <th className="pr-2 text-left font-mono">{glue.factors[i]}</th>
                  {row.map((v, j) => (
                    <td key={j} className="px-2 py-1 text-right tabular-nums" style={{ background: `rgba(16,185,129,${Math.min(0.6, Math.abs(v) / 0.03)})` }}>{num(v, 4)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
