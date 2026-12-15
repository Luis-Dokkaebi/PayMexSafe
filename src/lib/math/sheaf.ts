/**
 * Capa de coherencia estructural (inspirada en la teoría de haces de Grothendieck).
 *
 * Idea honesta: no es un método secreto ni garantiza ganancias. Usa dos herramientas
 * matemáticas publicadas y verificables:
 *
 * 1. Cohomología de la gráfica de monedas (descomposición de Hodge combinatoria).
 *    Las cotizaciones son una 1-cocadena ω (log-tipos de cambio por arista). Si existe un
 *    potencial φ con ω = δ⁰φ, las cotizaciones "pegan" en una sección global coherente.
 *    Si no, la clase [ω] ∈ H¹(G; ℝ) mide la inconsistencia triangular (posible arbitraje,
 *    dato viejo o error de captura). Se resuelve φ por mínimos cuadrados ponderados.
 *
 * 2. Condición de pegado (descenso) para matrices de covarianza locales.
 *    Cada corredor (MX–EE.UU., MX–China, …) estima la covarianza de sus factores: es una
 *    sección local sobre un abierto (subconjunto de factores). Las restricciones a los
 *    traslapes deben coincidir; la discrepancia es la obstrucción al pegado. El pegado
 *    promedia en traslapes y proyecta a la matriz semidefinida positiva más cercana.
 */
import { frobenius, nearestPsd, solve, type Matrix } from "./stats";

export type Currency = "MXN" | "USD" | "CNY" | "HKD";
export type DataKind = "dato_historico" | "supuesto" | "estimacion" | "sintetico";

/** rate = unidades de `quote` por 1 unidad de `base` (USD/MXN 17.2 ⇒ base USD, quote MXN). */
export interface Quote {
  base: Currency;
  quote: Currency;
  rate: number;
  weight?: number;
  source: string;
  asOf: string;
  kind: DataKind;
}

export interface CycleHolonomy {
  cycle: Currency[];
  /** Suma con signo de log-tipos alrededor del ciclo; 0 ⇔ coherente. */
  holonomy: number;
  bps: number;
}

export interface CoherenceResult {
  numeraire: Currency;
  /** φ(c) = ln(precio de c en numerario). */
  potential: Record<string, number>;
  /** Residuo por arista en puntos base: parte no exacta de ω. */
  residualsBps: { pair: string; bps: number }[];
  cycles: CycleHolonomy[];
  /** dim H¹ de la gráfica = E − V + componentes. */
  h1Dimension: number;
  /** ‖ω − δ⁰φ‖ en puntos base (norma ponderada). */
  obstructionBps: number;
  coherent: boolean;
}

const BPS = 10_000;

function vertices(quotes: readonly Quote[]): Currency[] {
  return [...new Set(quotes.flatMap((q) => [q.base, q.quote]))];
}

function components(nodes: readonly Currency[], quotes: readonly Quote[]): number {
  const parent = new Map(nodes.map((n) => [n, n] as [Currency, Currency]));
  const find = (x: Currency): Currency => (parent.get(x) === x ? x : find(parent.get(x) as Currency));
  quotes.forEach((q) => parent.set(find(q.base), find(q.quote)));
  return new Set(nodes.map(find)).size;
}

/** Holonomía de un ciclo cerrado de monedas usando las cotizaciones disponibles. */
export function cycleHolonomy(cycle: readonly Currency[], quotes: readonly Quote[]): number {
  let total = 0;
  for (let i = 0; i < cycle.length; i += 1) {
    const a = cycle[i];
    const b = cycle[(i + 1) % cycle.length];
    const direct = quotes.find((q) => q.base === a && q.quote === b);
    const inverse = quotes.find((q) => q.base === b && q.quote === a);
    if (direct) total += Math.log(direct.rate);
    else if (inverse) total -= Math.log(inverse.rate);
    else throw new Error(`Falta cotización ${a}/${b} para cerrar el ciclo`);
  }
  return total;
}

function triangles(nodes: readonly Currency[], quotes: readonly Quote[]): Currency[][] {
  const has = (a: Currency, b: Currency) => quotes.some((q) => (q.base === a && q.quote === b) || (q.base === b && q.quote === a));
  const out: Currency[][] = [];
  for (let i = 0; i < nodes.length; i += 1)
    for (let j = i + 1; j < nodes.length; j += 1)
      for (let k = j + 1; k < nodes.length; k += 1)
        if (has(nodes[i], nodes[j]) && has(nodes[j], nodes[k]) && has(nodes[k], nodes[i])) out.push([nodes[i], nodes[j], nodes[k]]);
  return out;
}

/** Resuelve φ por mínimos cuadrados ponderados (laplaciano reducido) y mide la obstrucción. */
export function analyzeCoherence(quotes: readonly Quote[], numeraire: Currency = "MXN", toleranceBps = 5): CoherenceResult {
  if (quotes.length === 0) throw new Error("Se requiere al menos una cotización");
  quotes.forEach((q) => {
    if (!(q.rate > 0)) throw new Error(`Cotización inválida ${q.base}/${q.quote}`);
  });
  const nodes = vertices(quotes);
  if (!nodes.includes(numeraire)) throw new Error("El numerario no aparece en las cotizaciones");
  if (components(nodes, quotes) !== 1) throw new Error("La gráfica de monedas no es conexa: no hay sección global");
  const free = nodes.filter((n) => n !== numeraire);
  const idx = new Map(free.map((c, i) => [c, i]));
  const lap: Matrix = free.map(() => free.map(() => 0));
  const rhs = free.map(() => 0);
  // ω(e) = ln(rate) ≈ φ(base) − φ(quote)
  quotes.forEach((q) => {
    const w = q.weight ?? 1;
    const omega = Math.log(q.rate);
    const b = idx.get(q.base);
    const c = idx.get(q.quote);
    if (b !== undefined) {
      lap[b][b] += w;
      rhs[b] += w * omega;
    }
    if (c !== undefined) {
      lap[c][c] += w;
      rhs[c] -= w * omega;
    }
    if (b !== undefined && c !== undefined) {
      lap[b][c] -= w;
      lap[c][b] -= w;
    }
  });
  const phiFree = solve(lap, rhs);
  const potential: Record<string, number> = { [numeraire]: 0 };
  free.forEach((c, i) => (potential[c] = phiFree[i]));
  const residualsBps = quotes.map((q) => ({
    pair: `${q.base}/${q.quote}`,
    bps: (Math.log(q.rate) - (potential[q.base] - potential[q.quote])) * BPS,
  }));
  const weightSum = quotes.reduce((s, q) => s + (q.weight ?? 1), 0);
  const obstructionBps = Math.sqrt(
    quotes.reduce((s, q, i) => s + (q.weight ?? 1) * residualsBps[i].bps ** 2, 0) / weightSum,
  );
  const cycles = triangles(nodes, quotes).map((cycle) => {
    const holonomy = cycleHolonomy(cycle, quotes);
    return { cycle, holonomy, bps: holonomy * BPS };
  });
  return {
    numeraire,
    potential,
    residualsBps,
    cycles,
    h1Dimension: quotes.length - nodes.length + 1,
    obstructionBps,
    coherent: cycles.every((c) => Math.abs(c.bps) <= toleranceBps),
  };
}

/** Tipo coherente para cualquier par (también los no cotizados): la sección global. */
export function gluedRate(result: CoherenceResult, base: Currency, quote: Currency): number {
  const pb = result.potential[base];
  const pq = result.potential[quote];
  if (pb === undefined || pq === undefined) throw new Error(`Sin sección global para ${base}/${quote}`);
  return Math.exp(pb - pq);
}

/* ---------------------------- Pegado de covarianzas ---------------------------- */

export interface LocalSection {
  id: string;
  label: string;
  factors: string[];
  cov: Matrix;
  /** Tamaño de muestra: peso en el pegado. */
  n: number;
  kind: DataKind;
}

export interface OverlapCheck {
  a: string;
  b: string;
  factors: string[];
  /** ‖Σ_a|U∩V − Σ_b|U∩V‖_F / ‖Σ_a|U∩V‖_F */
  relativeDiscrepancy: number;
}

export interface GlueResult {
  factors: string[];
  cov: Matrix;
  overlaps: OverlapCheck[];
  /** Máxima discrepancia relativa en traslapes: 0 ⇔ las secciones pegan exactamente. */
  obstruction: number;
  uncoveredPairs: [string, string][];
  psdAdjusted: boolean;
}

function restrict(section: LocalSection, factors: readonly string[]): Matrix {
  const ids = factors.map((f) => section.factors.indexOf(f));
  return ids.map((i) => ids.map((j) => section.cov[i][j]));
}

/** Pega secciones locales de covarianza en una global y reporta la obstrucción. */
export function glueCovariances(sections: readonly LocalSection[]): GlueResult {
  if (sections.length === 0) throw new Error("Sin secciones locales");
  sections.forEach((s) => {
    if (s.cov.length !== s.factors.length) throw new Error(`Dimensión inválida en ${s.id}`);
  });
  const factors = [...new Set(sections.flatMap((s) => s.factors))];
  const n = factors.length;
  const sum: Matrix = Array.from({ length: n }, () => Array(n).fill(0));
  const wts: Matrix = Array.from({ length: n }, () => Array(n).fill(0));
  sections.forEach((s) => {
    s.factors.forEach((fi, i) =>
      s.factors.forEach((fj, j) => {
        const gi = factors.indexOf(fi);
        const gj = factors.indexOf(fj);
        sum[gi][gj] += s.n * s.cov[i][j];
        wts[gi][gj] += s.n;
      }),
    );
  });
  const uncoveredPairs: [string, string][] = [];
  const raw = sum.map((row, i) =>
    row.map((x, j) => {
      if (wts[i][j] === 0) {
        if (i < j) uncoveredPairs.push([factors[i], factors[j]]);
        return 0;
      }
      return x / wts[i][j];
    }),
  );
  const overlaps: OverlapCheck[] = [];
  for (let a = 0; a < sections.length; a += 1) {
    for (let b = a + 1; b < sections.length; b += 1) {
      const common = sections[a].factors.filter((f) => sections[b].factors.includes(f));
      if (common.length === 0) continue;
      const ra = restrict(sections[a], common);
      const rb = restrict(sections[b], common);
      const diff = ra.map((row, i) => row.map((x, j) => x - rb[i][j]));
      overlaps.push({
        a: sections[a].id,
        b: sections[b].id,
        factors: common,
        relativeDiscrepancy: frobenius(diff) / Math.max(frobenius(ra), 1e-300),
      });
    }
  }
  const cov = nearestPsd(raw);
  const psdAdjusted = frobenius(cov.map((row, i) => row.map((x, j) => x - raw[i][j]))) > 1e-9 * Math.max(frobenius(raw), 1);
  return {
    factors,
    cov,
    overlaps,
    obstruction: overlaps.reduce((m, o) => Math.max(m, o.relativeDiscrepancy), 0),
    uncoveredPairs,
    psdAdjusted,
  };
}
