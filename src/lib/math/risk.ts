/**
 * Motor de riesgo cambiario multimoneda para cuentas por pagar de un importador.
 * Separado por completo del motor de siniestros de mercancía (actuarial.ts).
 *
 * Retornos logarítmicos conjuntos con t de Student multivariada (colas pesadas,
 * dependencia en cola) y covarianza pegada por la capa de haces. No asume normalidad.
 */
import { DAYS_PER_YEAR, forwardRate, garmanKohlhagen } from "./fx";
import { gaussian, mulberry32, studentScale } from "./rng";
import { cholesky, matvec, tailRisk, type Matrix, type TailRisk } from "./stats";

export interface Exposure {
  /** Moneda de factura. */
  currency: string;
  /** Monto en moneda de factura. */
  amount: number;
  /** Tipo spot en MXN por unidad de moneda. */
  spotMxn: number;
  /** Tasa anual continua de la moneda extranjera (supuesto si no hay fuente). */
  rForeign: number;
}

export interface MarketAssumptions {
  /** Tasa anual continua MXN. */
  rMxn: number;
  /** Covarianza anual de log-retornos (factores = monedas de las exposiciones, en orden). */
  annualCov: Matrix;
  /** Grados de libertad de la t (∞ ≈ normal). */
  nu: number;
}

export interface HedgePlan {
  id: "sin_cobertura" | "forward_parcial" | "forward_total" | "opcion_call";
  label: string;
  /** Proporción cubierta con forward (0–1). */
  forwardRatio: number;
  /** Proporción cubierta con call ATM-forward (0–1). */
  optionRatio: number;
}

export const HEDGE_PLANS: readonly HedgePlan[] = Object.freeze([
  { id: "sin_cobertura", label: "Sin cobertura", forwardRatio: 0, optionRatio: 0 },
  { id: "forward_parcial", label: "Forward 50 %", forwardRatio: 0.5, optionRatio: 0 },
  { id: "forward_total", label: "Forward 100 %", forwardRatio: 1, optionRatio: 0 },
  { id: "opcion_call", label: "Opción call 100 % (indicativa)", forwardRatio: 0, optionRatio: 1 },
]);

export interface SimulationConfig {
  days: number;
  paths: number;
  seed: number;
}

export interface PlanResult {
  plan: HedgePlan;
  /** Costo de protección inicial en MXN (primas de opción indicativas). */
  upfrontMxn: number;
  /** Pérdida vs costo presupuestado al forward (positivo = pagas más). */
  risk95: TailRisk;
  risk99: TailRisk;
  /** Percentiles del costo total en MXN. */
  costP5: number;
  costP50: number;
  costP95: number;
}

export interface RiskReport {
  budgetMxn: number;
  spotCostMxn: number;
  forwards: Record<string, number>;
  plans: PlanResult[];
  seed: number;
  paths: number;
}

function validate(exposures: readonly Exposure[], market: MarketAssumptions, cfg: SimulationConfig): void {
  if (exposures.length === 0) throw new Error("Agrega al menos una exposición");
  exposures.forEach((e) => {
    if (!(e.amount > 0) || !(e.spotMxn > 0)) throw new Error(`Exposición inválida en ${e.currency}`);
  });
  if (market.annualCov.length !== exposures.length) throw new Error("La covarianza no coincide con las exposiciones");
  if (!(cfg.days > 0) || !(cfg.paths >= 100)) throw new Error("Plazo o número de trayectorias inválidos");
}

/** Simula el costo MXN de pagar las exposiciones al vencimiento bajo cada plan de cobertura. */
export function simulatePayables(
  exposures: readonly Exposure[],
  market: MarketAssumptions,
  cfg: SimulationConfig,
  plans: readonly HedgePlan[] = HEDGE_PLANS,
): RiskReport {
  validate(exposures, market, cfg);
  const years = cfg.days / DAYS_PER_YEAR;
  const L = cholesky(market.annualCov.map((row) => row.map((x) => x * years)));
  const fwd = exposures.map((e) => forwardRate(e.spotMxn, market.rMxn, e.rForeign, years));
  const vols = market.annualCov.map((row, i) => Math.sqrt(row[i]));
  const premiums = exposures.map((e, i) =>
    garmanKohlhagen({ spot: e.spotMxn, strike: fwd[i], years, vol: vols[i], rDomestic: market.rMxn, rForeign: e.rForeign, type: "call" }),
  );
  const budget = exposures.reduce((s, e, i) => s + e.amount * fwd[i], 0);
  const rng = mulberry32(cfg.seed);
  const drift = market.annualCov.map((row, i) => -0.5 * row[i] * years);
  const costs = plans.map(() => [] as number[]);
  for (let p = 0; p < cfg.paths; p += 1) {
    const scale = Number.isFinite(market.nu) ? studentScale(rng, market.nu) : 1;
    const z = exposures.map(() => gaussian(rng) * scale);
    const shock = matvec(L, z);
    // Martingala bajo la medida forward: E[S_T] = F.
    const spotT = exposures.map((_, i) => fwd[i] * Math.exp(drift[i] + shock[i]));
    plans.forEach((plan, k) => {
      const cost = exposures.reduce((s, e, i) => {
        const fwdPart = plan.forwardRatio * e.amount * fwd[i];
        const optPart = plan.optionRatio * e.amount * (Math.min(spotT[i], fwd[i]) + premiums[i] * Math.exp(market.rMxn * years));
        const open = (1 - plan.forwardRatio - plan.optionRatio) * e.amount * spotT[i];
        return s + fwdPart + optPart + open;
      }, 0);
      costs[k].push(cost);
    });
  }
  const results = plans.map((plan, k) => {
    const sorted = [...costs[k]].sort((a, b) => a - b);
    const losses = sorted.map((c) => c - budget);
    const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
    return {
      plan,
      upfrontMxn: exposures.reduce((s, e, i) => s + plan.optionRatio * e.amount * premiums[i], 0),
      risk95: tailRisk(losses, 0.95),
      risk99: tailRisk(losses, 0.99),
      costP5: at(0.05),
      costP50: at(0.5),
      costP95: at(0.95),
    };
  });
  return {
    budgetMxn: budget,
    spotCostMxn: exposures.reduce((s, e) => s + e.amount * e.spotMxn, 0),
    forwards: Object.fromEntries(exposures.map((e, i) => [e.currency, fwd[i]])),
    plans: results,
    seed: cfg.seed,
    paths: cfg.paths,
  };
}

export interface StressScenario {
  id: string;
  label: string;
  /** Choque multiplicativo por moneda sobre el spot (0.15 = +15 % MXN más débil). */
  shocks: Record<string, number>;
  kind: "hipotetico" | "historico_referencial";
}

export const STRESS_SCENARIOS: readonly StressScenario[] = Object.freeze([
  { id: "mxn_-10", label: "Peso se deprecia 10 % frente a todo", shocks: { USD: 0.1, CNY: 0.1, HKD: 0.1 }, kind: "hipotetico" },
  { id: "mxn_-25", label: "Choque severo: peso −25 %", shocks: { USD: 0.25, CNY: 0.25, HKD: 0.25 }, kind: "hipotetico" },
  { id: "cny_up", label: "Yuan se aprecia 8 % y peso estable vs USD", shocks: { USD: 0, CNY: 0.08, HKD: 0 }, kind: "hipotetico" },
  { id: "mxn_+8", label: "Peso se aprecia 8 %", shocks: { USD: -0.08, CNY: -0.08, HKD: -0.08 }, kind: "hipotetico" },
]);

/** Costo adicional en MXN (sin cobertura) bajo un escenario de estrés determinista. */
export function stressImpact(exposures: readonly Exposure[], scenario: StressScenario): number {
  return exposures.reduce((s, e) => s + e.amount * e.spotMxn * (scenario.shocks[e.currency] ?? 0), 0);
}
