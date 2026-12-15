"use client";

import { useMemo, useState } from "react";
import { Histogram } from "@/components/charts/Histogram";
import { Field, inputCls, Stat } from "@/components/ui";
import { mxn, num, pct } from "@/lib/format";
import { aggregateLoss, limitedCredibility, lossRatio, ruinProbability, type FrequencySeverity } from "@/lib/math/actuarial";
import { DEMO_CASE } from "@/lib/sim/demo-case";

export function CargoLab() {
  const [fs, setFs] = useState<FrequencySeverity>({ ...DEMO_CASE.cargo });
  const [premium, setPremium] = useState(120000);
  const [capital, setCapital] = useState(1_500_000);
  const [seed, setSeed] = useState(7);
  const r = useMemo(() => aggregateLoss(fs, 20000, seed), [fs, seed]);
  const set = (k: keyof FrequencySeverity, v: number) => setFs((s) => ({ ...s, [k]: v }));
  const theta = premium / Math.max(r.expectedLoss, 1) - 1;
  const lr = lossRatio(r, premium);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 rounded-2xl border border-slate-200 p-5 md:grid-cols-4">
        <Field label="λ siniestros por embarque" hint="Supuesto"><input className={inputCls} type="number" step="0.001" min={0} value={fs.lambdaPerShipment} onChange={(e) => set("lambdaPerShipment", Number(e.target.value))} /></Field>
        <Field label="Embarques por año"><input className={inputCls} type="number" min={1} value={fs.shipments} onChange={(e) => set("shipments", Number(e.target.value))} /></Field>
        <Field label="Severidad media (MXN)" hint="Lognormal, supuesto"><input className={inputCls} type="number" min={1} value={fs.severityMean} onChange={(e) => set("severityMean", Number(e.target.value))} /></Field>
        <Field label="Coef. de variación" hint="> 1 = cola pesada"><input className={inputCls} type="number" step="0.1" min={0.1} value={fs.severityCv} onChange={(e) => set("severityCv", Number(e.target.value))} /></Field>
        <Field label="Deducible (MXN)"><input className={inputCls} type="number" min={0} value={fs.deductible} onChange={(e) => set("deductible", Number(e.target.value))} /></Field>
        <Field label="Siniestros históricos observados"><input className={inputCls} type="number" min={0} value={fs.observedClaims} onChange={(e) => set("observedClaims", Number(e.target.value))} /></Field>
        <Field label="Semilla"><input className={inputCls} type="number" min={0} value={seed} onChange={(e) => setSeed(Math.trunc(Number(e.target.value)))} /></Field>
      </div>
      {r.sampleWarning && <p role="note" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{r.sampleWarning} Credibilidad Z = {num(limitedCredibility(fs.observedClaims), 2)}.</p>}
      <div className="grid gap-3 md:grid-cols-5">
        <Stat label="Pérdida esperada anual" value={mxn(r.expectedLoss)} />
        <Stat label="Desviación estándar" value={mxn(r.stdLoss)} />
        <Stat label="VaR 99.5 %" value={mxn(r.var995)} />
        <Stat label="TVaR 99.5 %" value={mxn(r.tvar995)} />
        <Stat label="P(sin siniestros)" value={pct(r.probabilityNoClaims)} />
      </div>
      <div className="rounded-2xl border border-slate-200 p-5">
        <Histogram
          label="Distribución de pérdida agregada anual de carga"
          bins={r.histogram}
          markers={[
            { at: r.expectedLoss, label: "Pérdida esperada", color: "#059669" },
            { at: r.var995, label: "VaR 99.5 %", color: "#e11d48" },
          ]}
        />
        <p className="mt-2 text-xs text-slate-500">Escala vertical en raíz cuadrada para que la cola sea visible. 20 000 años simulados.</p>
      </div>

      <div id="capital" className="rounded-2xl border border-slate-200 p-5">
        <h3 className="text-lg font-semibold">Capital &amp; Reserve Lab <span className="ml-2 align-middle text-xs font-normal text-amber-700">solo simulación</span></h3>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          <Field label="Prima comercial anual hipotética (MXN)"><input className={inputCls} type="number" min={1} value={premium} onChange={(e) => setPremium(Number(e.target.value))} /></Field>
          <Field label="Capital inicial hipotético u (MXN)"><input className={inputCls} type="number" min={0} value={capital} onChange={(e) => setCapital(Number(e.target.value))} /></Field>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <Stat label="Capital económico indicativo" value={mxn(r.economicCapital)} hint="VaR 99.5 % − pérdida esperada" />
          <Stat label="Siniestralidad esperada (S/P)" value={pct(lr.expected)} hint={`En el percentil 99.5: ${pct(lr.p995)}`} />
          <Stat label="Recargo implícito θ" value={pct(theta)} hint="P = (1+θ)·E[S]" />
          <Stat
            label="Ruina (Lundberg, aprox. exponencial)"
            value={theta > 0 ? pct(ruinProbability(capital, theta, fs.severityMean)) : "θ ≤ 0: ruina segura"}
            hint="Aproximación de libro de texto; no es requerimiento regulatorio"
          />
        </div>
        <p className="mt-4 text-sm text-slate-600">
          Este módulo no acepta depósitos, aportaciones, primas ni dinero de importadores, y no crea una mutualidad ni un fondo. Las reservas técnicas
          reales corresponden a una aseguradora autorizada bajo la regulación aplicable.
        </p>
        <table className="mt-4 w-full text-sm">
          <caption className="text-left font-medium">Separación de patrimonios (cada uno con entidad, cuenta, contabilidad y controles propios)</caption>
          <tbody>
            {[
              ["Equity de Pay Mex", "Socios / inversionistas de la startup"],
              ["Caja de la startup", "Operación de Pay Mex"],
              ["Dinero de clientes", "No lo recibe Pay Mex en el MVP"],
              ["Primas de seguros", "Aseguradora autorizada"],
              ["Reservas técnicas", "Aseguradora autorizada"],
              ["Capital de un fondo", "Vehículo separado, solo si se estructura legalmente"],
            ].map(([a, b]) => (
              <tr key={a} className="border-t border-slate-100"><th className="py-1.5 text-left font-normal">{a}</th><td className="text-slate-600">{b}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
