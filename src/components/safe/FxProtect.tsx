"use client";

import { useMemo, useState } from "react";
import { Bars } from "@/components/charts/Bars";
import { Badge, DemoBanner, Field, inputCls, Stat } from "@/components/ui";
import { mxn, num } from "@/lib/format";
import { simulatePayables, stressImpact, STRESS_SCENARIOS } from "@/lib/math/risk";
import { analyzeCoherence, glueCovariances, gluedRate } from "@/lib/math/sheaf";
import { CORRIDORS, FX_DEFAULTS, FxFormSchema, QUOTE_STATUSES, type FxForm } from "@/lib/safe/fx-form";
import { DEMO_CASE } from "@/lib/sim/demo-case";

const PATHS = 8000;
const PLAN_COLORS = ["#f43f5e", "#f59e0b", "#10b981", "#6366f1"];

function compute(form: FxForm) {
  const coh = analyzeCoherence(DEMO_CASE.quotes, "MXN");
  const glue = glueCovariances(DEMO_CASE.localSections);
  const i = glue.factors.indexOf(form.currency);
  const spot = gluedRate(coh, form.currency, "MXN");
  const rForeign = DEMO_CASE.rates[form.currency];
  const report = simulatePayables(
    [{ currency: form.currency, amount: form.amount, spotMxn: spot, rForeign }],
    { rMxn: DEMO_CASE.rates.MXN, annualCov: [[glue.cov[i][i]]], nu: form.nu },
    { days: form.days, paths: PATHS, seed: form.seed },
  );
  const exposure = [{ currency: form.currency, amount: form.amount, spotMxn: spot, rForeign }];
  const stress = STRESS_SCENARIOS.map((s) => ({ ...s, impact: stressImpact(exposure, s) }));
  const fit = report.plans.find((p) => p.risk99.es <= form.appetiteMxn);
  return { coh, spot, vol: Math.sqrt(glue.cov[i][i]), report, stress, fit };
}

export function FxProtect() {
  const [draft, setDraft] = useState<FxForm>(FX_DEFAULTS);
  const [form, setForm] = useState<FxForm>(FX_DEFAULTS);
  const [errors, setErrors] = useState<string[]>([]);
  const result = useMemo(() => compute(form), [form]);
  const set = <K extends keyof FxForm>(k: K, v: FxForm[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const cnyQuote = DEMO_CASE.quotes.find((q) => q.base === "CNY" && q.quote === "MXN");

  return (
    <div className="space-y-8">
      <DemoBanner>
        Mercado sintético y tasas supuestas. Forward y primas son indicativos calculados por Pay Mex, no cotizaciones. No se envían órdenes ni se
        ejecutan pagos.
      </DemoBanner>

      <form
        className="grid gap-4 rounded-2xl border border-slate-200 p-5 md:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = FxFormSchema.safeParse(draft);
          if (!parsed.success) {
            setErrors(parsed.error.issues.map((i) => i.message));
            return;
          }
          setErrors([]);
          setForm(parsed.data);
        }}
      >
        <Field label="Corredor">
          <select
            className={inputCls}
            value={draft.corridor}
            onChange={(e) => {
              const corridor = e.target.value as FxForm["corridor"];
              setDraft((d) => ({ ...d, corridor, currency: corridor === "mx-us" ? "USD" : d.currency }));
            }}
          >
            {Object.entries(CORRIDORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </Field>
        <Field label="Moneda de la factura" hint="La moneda real de factura y liquidación define la exposición.">
          <select className={inputCls} value={draft.currency} onChange={(e) => set("currency", e.target.value as FxForm["currency"])}>
            {CORRIDORS[draft.corridor].currencies.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Importe">
          <input className={inputCls} type="number" min={1} value={draft.amount} onChange={(e) => set("amount", Number(e.target.value))} />
        </Field>
        <Field label="Días a la fecha de pago">
          <input className={inputCls} type="number" min={1} max={730} value={draft.days} onChange={(e) => set("days", Number(e.target.value))} />
        </Field>
        <Field label="Proveedor">
          <input className={inputCls} value={draft.supplier} onChange={(e) => set("supplier", e.target.value)} />
        </Field>
        <Field label="Destino">
          <input className={inputCls} value={draft.destination} onChange={(e) => set("destination", e.target.value)} />
        </Field>
        <Field label="Propósito comercial">
          <input className={inputCls} value={draft.purpose} onChange={(e) => set("purpose", e.target.value)} />
        </Field>
        <Field label="Pérdida máxima tolerable (ES 99 %, MXN)" hint="Tu apetito de riesgo declarado.">
          <input className={inputCls} type="number" min={0} value={draft.appetiteMxn} onChange={(e) => set("appetiteMxn", Number(e.target.value))} />
        </Field>
        <Field label="Grosor de colas (ν de Student)" hint="Menor ν = colas más pesadas. 200 ≈ normal.">
          <input className={inputCls} type="number" min={3} max={200} value={draft.nu} onChange={(e) => set("nu", Number(e.target.value))} />
        </Field>
        <Field label="Semilla (reproducibilidad)">
          <input className={inputCls} type="number" min={0} value={draft.seed} onChange={(e) => set("seed", Math.trunc(Number(e.target.value)))} />
        </Field>
        <div className="flex items-end md:col-span-2">
          <button type="submit" className="rounded-lg bg-emerald-600 px-5 py-2.5 font-medium text-white hover:bg-emerald-700">Calcular exposición y escenarios</button>
        </div>
        {errors.length > 0 && (
          <ul role="alert" className="list-disc pl-5 text-sm text-rose-700 md:col-span-3">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        )}
      </form>

      <section aria-labelledby="exp-title">
        <h2 id="exp-title" className="text-lg font-semibold">1. Tu exposición</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-4">
          <Stat label={`Tipo ${form.currency}/MXN coherente`} value={num(result.spot, 4)} hint="Sección global de la capa de haces" />
          <Stat label="Exposición al spot" value={mxn(form.amount * result.spot)} hint={`${num(form.amount)} ${form.currency}`} />
          <Stat label="Costo presupuestado al forward" value={mxn(result.report.budgetMxn)} hint={`Forward indicativo ${num(result.report.forwards[form.currency], 4)}`} />
          <Stat label="Volatilidad anual usada" value={`${num(result.vol * 100, 1)} %`} hint="Covarianza pegada entre corredores (sintética)" />
        </div>
        {form.currency === "CNY" && cnyQuote && (
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            La cotización directa CNY/MXN ({cnyQuote.rate}) no coincide con USD/MXN ÷ USD/CNY. La holonomía del ciclo es{" "}
            <strong>{num(Math.abs(result.coh.cycles.find((c) => c.cycle.includes("CNY") && c.cycle.includes("USD") && c.cycle.includes("MXN"))?.bps ?? 0), 1)} pb</strong>.
            Usamos el tipo coherente {num(result.spot, 4)} y marcamos el dato para revisión.
          </p>
        )}
      </section>

      <section aria-labelledby="cmp-title">
        <h2 id="cmp-title" className="text-lg font-semibold">2. Escenarios y comparación de alternativas</h2>
        <p className="mt-1 text-sm text-slate-600">
          {num(PATHS)} escenarios con t de Student (ν = {form.nu}), semilla {form.seed}. Pérdida = lo que pagarías por encima del costo presupuestado al forward.
        </p>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-medium">Expected Shortfall 99 % (pérdida promedio en el peor 1 %)</h3>
            <div className="mt-4">
              <Bars unit="MXN" rows={result.report.plans.map((p, i) => ({ label: p.plan.label, value: p.risk99.es, color: PLAN_COLORS[i], note: p.upfrontMxn > 0 ? `Prima indicativa por adelantado: ${mxn(p.upfrontMxn)}` : undefined }))} />
            </div>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 p-5">
            <table className="w-full text-sm">
              <caption className="text-left font-medium">Costo total en MXN por alternativa</caption>
              <thead className="text-xs text-slate-500">
                <tr><th className="py-2 text-left">Alternativa</th><th className="text-right">P5</th><th className="text-right">Mediana</th><th className="text-right">P95</th><th className="text-right">VaR 95</th></tr>
              </thead>
              <tbody>
                {result.report.plans.map((p) => (
                  <tr key={p.plan.id} className="border-t border-slate-100">
                    <td className="py-2">{p.plan.label}</td>
                    <td className="text-right tabular-nums">{num(p.costP5)}</td>
                    <td className="text-right tabular-nums">{num(p.costP50)}</td>
                    <td className="text-right tabular-nums">{num(p.costP95)}</td>
                    <td className="text-right tabular-nums">{num(p.risk95.var)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-slate-500">
              Un forward fija el costo pero elimina el beneficio si el peso se aprecia. Una opción limita la pérdida a cambio de una prima. Ninguna
              alternativa garantiza que no haya pérdidas: existen riesgo de contraparte, de liquidez y de base.
            </p>
          </div>
        </div>
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm">
          {result.fit ? (
            <p><strong>Dentro de tu apetito:</strong> la alternativa de menor protección que mantiene el ES 99 % ≤ {mxn(form.appetiteMxn)} es <strong>{result.fit.plan.label}</strong>. Es un análisis, no una recomendación de inversión.</p>
          ) : (
            <p>Ninguna alternativa cumple tu apetito declarado; revisa el monto o el plazo.</p>
          )}
        </div>
      </section>

      <section aria-labelledby="stress-title">
        <h2 id="stress-title" className="text-lg font-semibold">3. Escenarios adversos (hipotéticos)</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-4">
          {result.stress.map((s) => (
            <Stat key={s.id} label={s.label} value={`${s.impact >= 0 ? "+" : ""}${mxn(s.impact)}`} hint="Sin cobertura · choque hipotético" />
          ))}
        </div>
      </section>

      <section aria-labelledby="req-title" className="rounded-2xl border border-slate-200 p-5">
        <h2 id="req-title" className="text-lg font-semibold">4. Solicitar cotización a contraparte autorizada</h2>
        <ol className="mt-3 flex flex-wrap gap-2 text-xs">
          {QUOTE_STATUSES.map((s, i) => (
            <li key={s}><Badge tone={i === 0 ? "cyan" : "slate"}>{i + 1}. {s}</Badge></li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-slate-600">
          Estado actual: <strong>análisis</strong>. Aún no hay una contraparte autorizada integrada, así que la solicitud no puede enviarse desde aquí.
          Cuando exista la integración, la solicitud pasará por aprobación humana (cuatro ojos) antes de salir.
        </p>
        <button type="button" disabled className="mt-3 cursor-not-allowed rounded-lg bg-slate-200 px-4 py-2 text-sm text-slate-500" aria-describedby="req-title">
          Solicitar cotización (requiere integración)
        </button>
      </section>
    </div>
  );
}
