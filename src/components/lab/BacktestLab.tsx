"use client";

import { useMemo, useState } from "react";
import { Badge, Field, inputCls } from "@/components/ui";
import { num } from "@/lib/format";
import { backtestVar, CHI2_95_1DF, syntheticReturns } from "@/lib/math/backtest";

export function BacktestLab() {
  const [nu, setNu] = useState(4);
  const [seed, setSeed] = useState(11);
  const rows = useMemo(() => backtestVar(syntheticReturns(2000, 0.007, nu, seed)), [nu, seed]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="ν de la serie sintética" hint="Colas reales del peso suelen ser más pesadas que la normal">
          <input className={inputCls} type="number" min={3} max={200} value={nu} onChange={(e) => setNu(Number(e.target.value))} />
        </Field>
        <Field label="Semilla"><input className={inputCls} type="number" min={0} value={seed} onChange={(e) => setSeed(Math.trunc(Number(e.target.value)))} /></Field>
      </div>
      <table className="w-full text-sm">
        <caption className="text-left text-xs text-slate-500">VaR 99 % diario, ventana móvil de 250 días, 1 750 días evaluados. Prueba de Kupiec (crítico {CHI2_95_1DF}).</caption>
        <thead className="text-xs text-slate-500"><tr><th className="text-left">Modelo</th><th className="text-right">Excepciones</th><th className="text-right">Esperadas</th><th className="text-right">LR</th><th className="text-right">Resultado</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.model} className="border-t border-slate-100">
              <td className="py-2">{r.model}</td>
              <td className="text-right tabular-nums">{r.exceptions}</td>
              <td className="text-right tabular-nums">{num(r.expected, 1)}</td>
              <td className="text-right tabular-nums">{num(r.lr, 2)}</td>
              <td className="text-right">{r.rejected ? <Badge tone="rose">Rechazado</Badge> : <Badge tone="emerald">No rechazado</Badge>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-slate-600">
        Riesgo de modelo: suponer normalidad subestima la cola. Por eso Pay Mex Safe usa t de Student y reporta ES además de VaR. Serie sintética: no
        es historia real del tipo de cambio.
      </p>
    </div>
  );
}
