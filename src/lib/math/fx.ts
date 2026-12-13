/**
 * Fórmulas FX cerradas. Garman-Kohlhagen y forward por paridad cubierta adaptados de
 * Luis-Dokkaebi/PayMexTriple (shared/lib/fx.ts). Los resultados son indicativos:
 * el precio real de un derivado lo fija una contraparte autorizada.
 */

export type OptionType = "call" | "put";
export const DAYS_PER_YEAR = 365;

/** CDF normal estándar (Abramowitz-Stegun 7.1.26, error < 1.5e-7). */
export function normCdf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * z);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return 0.5 * (1 + sign * (1 - poly * Math.exp(-z * z)));
}

export interface GkInput {
  spot: number;
  strike: number;
  years: number;
  vol: number;
  rDomestic: number;
  rForeign: number;
  type: OptionType;
}

/** Prima Garman-Kohlhagen en moneda doméstica por unidad de moneda extranjera. */
export function garmanKohlhagen({ spot, strike, years, vol, rDomestic, rForeign, type }: GkInput): number {
  if (!(spot > 0) || !(strike > 0)) throw new Error("Spot y strike deben ser positivos");
  if (!(vol > 0)) throw new Error("La volatilidad debe ser positiva");
  if (years <= 0) return type === "call" ? Math.max(spot - strike, 0) : Math.max(strike - spot, 0);
  const sqrtT = Math.sqrt(years);
  const d1 = (Math.log(spot / strike) + (rDomestic - rForeign + (vol * vol) / 2) * years) / (vol * sqrtT);
  const d2 = d1 - vol * sqrtT;
  const dfF = Math.exp(-rForeign * years);
  const dfD = Math.exp(-rDomestic * years);
  return type === "call"
    ? spot * dfF * normCdf(d1) - strike * dfD * normCdf(d2)
    : strike * dfD * normCdf(-d2) - spot * dfF * normCdf(-d1);
}

/** Forward por paridad cubierta de tasas (capitalización continua). */
export function forwardRate(spot: number, rDomestic: number, rForeign: number, years: number): number {
  return spot * Math.exp((rDomestic - rForeign) * years);
}
