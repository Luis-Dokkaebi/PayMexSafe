/**
 * Motor actuarial de siniestros de mercancía (seguro de carga). Separado del riesgo FX.
 * Frecuencia Poisson × severidad lognormal. Parámetros = supuestos marcados hasta que
 * existan datos de siniestros válidos con exposición y periodo definidos.
 * Lundberg adaptado de Luis-Dokkaebi/PayMexTriple (shared/lib/actuarial.ts).
 */
import { gaussian, mulberry32, poisson } from "./rng";
import { mean, percentile, stdev } from "./stats";

export interface FrequencySeverity {
  /** Siniestros esperados por embarque. */
  lambdaPerShipment: number;
  shipments: number;
  /** Severidad lognormal: media y coeficiente de variación del monto (MXN). */
  severityMean: number;
  severityCv: number;
  /** Deducible por siniestro (MXN). */
  deductible: number;
  /** Datos históricos usados para calibrar; 0 = parámetros supuestos. */
  observedClaims: number;
}

export interface AggregateLossResult {
  expectedLoss: number;
  stdLoss: number;
  var995: number;
  tvar995: number;
  /** Capital económico indicativo = VaR 99.5 % − pérdida esperada. */
  economicCapital: number;
  /** Prima pura por embarque. */
  purePremiumPerShipment: number;
  probabilityNoClaims: number;
  sampleWarning: string | null;
  histogram: { from: number; to: number; count: number }[];
}

export const MIN_CREDIBLE_CLAIMS = 30;

function lognormalParams(m: number, cv: number): { mu: number; sigma: number } {
  const sigma2 = Math.log(1 + cv * cv);
  return { mu: Math.log(m) - sigma2 / 2, sigma: Math.sqrt(sigma2) };
}

/** Distribución de pérdida agregada S = Σ max(X_i − d, 0), N ~ Poisson(λ·n). */
export function aggregateLoss(fs: FrequencySeverity, paths: number, seed: number): AggregateLossResult {
  if (!(fs.lambdaPerShipment >= 0) || !(fs.shipments > 0)) throw new Error("Frecuencia o exposición inválidas");
  if (!(fs.severityMean > 0) || !(fs.severityCv > 0)) throw new Error("Severidad inválida");
  const rng = mulberry32(seed);
  const { mu, sigma } = lognormalParams(fs.severityMean, fs.severityCv);
  const lambda = fs.lambdaPerShipment * fs.shipments;
  const totals: number[] = [];
  for (let p = 0; p < paths; p += 1) {
    const n = poisson(rng, lambda);
    let s = 0;
    for (let k = 0; k < n; k += 1) s += Math.max(Math.exp(mu + sigma * gaussian(rng)) - fs.deductible, 0);
    totals.push(s);
  }
  const sorted = totals.sort((a, b) => a - b);
  const el = mean(sorted);
  const v = percentile(sorted, 0.995);
  const tail = sorted.filter((x) => x >= v);
  const max = sorted[sorted.length - 1] || 1;
  const bins = 24;
  const histogram = Array.from({ length: bins }, (_, i) => ({ from: (i * max) / bins, to: ((i + 1) * max) / bins, count: 0 }));
  sorted.forEach((x) => (histogram[Math.min(bins - 1, Math.floor((x / max) * bins))].count += 1));
  return {
    expectedLoss: el,
    stdLoss: stdev(sorted),
    var995: v,
    tvar995: mean(tail),
    economicCapital: Math.max(v - el, 0),
    purePremiumPerShipment: el / fs.shipments,
    probabilityNoClaims: Math.exp(-lambda),
    sampleWarning:
      fs.observedClaims < MIN_CREDIBLE_CLAIMS
        ? `Solo ${fs.observedClaims} siniestros observados (< ${MIN_CREDIBLE_CLAIMS}): parámetros son supuestos, no calibración.`
        : null,
    histogram,
  };
}

/** Credibilidad de Bühlmann limitada: Z = min(1, sqrt(n / n_full)). */
export function limitedCredibility(observed: number, fullStandard = 1082): number {
  return Math.min(1, Math.sqrt(Math.max(observed, 0) / fullStandard));
}

/** Coeficiente de ajuste de Lundberg para reclamaciones exponenciales: R = θ / ((1+θ)μ). */
export function adjustmentCoefficient(theta: number, meanClaim: number): number {
  if (!(theta > 0)) throw new Error("El recargo θ debe ser positivo");
  if (!(meanClaim > 0)) throw new Error("La reclamación media debe ser positiva");
  return theta / ((1 + theta) * meanClaim);
}

/** Probabilidad de ruina (reclamaciones exponenciales): ψ(u) = e^{−Ru}/(1+θ). */
export function ruinProbability(u: number, theta: number, meanClaim: number): number {
  return Math.exp(-adjustmentCoefficient(theta, meanClaim) * u) / (1 + theta);
}

/** Simulación de siniestralidad: distribución del índice S/P dada una prima comercial. */
export function lossRatio(losses: AggregateLossResult, premium: number): { expected: number; p995: number } {
  if (!(premium > 0)) throw new Error("La prima debe ser positiva");
  return { expected: losses.expectedLoss / premium, p995: losses.var995 / premium };
}
