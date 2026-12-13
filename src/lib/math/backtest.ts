/**
 * Backtesting de VaR y riesgo de modelo. Serie SINTÉTICA de retornos con colas pesadas:
 * compara un VaR normal (supuesto ingenuo) contra uno empírico y aplica la prueba de
 * proporción de fallas de Kupiec (POF).
 */
import { gaussian, mulberry32, studentScale } from "./rng";
import { mean, percentile, stdev } from "./stats";

export function syntheticReturns(n: number, dailyVol: number, nu: number, seed: number): number[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => gaussian(rng) * studentScale(rng, nu) * dailyVol);
}

/** Estadístico LR de Kupiec; ~χ²(1). Valor crítico al 95 %: 3.841. */
export function kupiecLR(exceptions: number, n: number, p: number): number {
  if (n <= 0) throw new Error("n debe ser positivo");
  const x = exceptions;
  const phat = x / n;
  const ll0 = (n - x) * Math.log(1 - p) + x * Math.log(p);
  const ll1 = (x === 0 ? 0 : x * Math.log(phat)) + (x === n ? 0 : (n - x) * Math.log(1 - phat));
  return -2 * (ll0 - ll1);
}

export const CHI2_95_1DF = 3.841;

export interface BacktestResult {
  model: string;
  exceptions: number;
  expected: number;
  lr: number;
  rejected: boolean;
}

/** VaR 99 % con ventana móvil: normal vs histórico. Pérdida = −retorno. */
export function backtestVar(returns: readonly number[], window = 250, level = 0.99): BacktestResult[] {
  if (returns.length <= window) throw new Error("La serie debe ser más larga que la ventana");
  const z = 2.3263478740408408;
  let normalExc = 0;
  let histExc = 0;
  const n = returns.length - window;
  for (let t = window; t < returns.length; t += 1) {
    const past = returns.slice(t - window, t);
    const loss = -returns[t];
    const varNormal = z * stdev(past) - mean(past);
    const varHist = percentile([...past].map((r) => -r).sort((a, b) => a - b), level);
    if (loss > varNormal) normalExc += 1;
    if (loss > varHist) histExc += 1;
  }
  const p = 1 - level;
  return [
    { model: "VaR normal (supuesto ingenuo)", exceptions: normalExc, expected: n * p, lr: kupiecLR(normalExc, n, p), rejected: kupiecLR(normalExc, n, p) > CHI2_95_1DF },
    { model: "VaR histórico (empírico)", exceptions: histExc, expected: n * p, lr: kupiecLR(histExc, n, p), rejected: kupiecLR(histExc, n, p) > CHI2_95_1DF },
  ];
}
