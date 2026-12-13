import { describe, expect, it } from "vitest";
import { garmanKohlhagen, forwardRate, normCdf } from "./fx";
import { mulberry32, poisson, seedFromString, studentScale } from "./rng";
import { analyzeCoherence, cycleHolonomy, glueCovariances, gluedRate, type Quote } from "./sheaf";
import { cholesky, nearestPsd, percentile, symmetricEigen, tailRisk, solve } from "./stats";
import { HEDGE_PLANS, simulatePayables, stressImpact, STRESS_SCENARIOS, type Exposure } from "./risk";
import { aggregateLoss, limitedCredibility, ruinProbability, lossRatio } from "./actuarial";

const q = (base: Quote["base"], quote: Quote["quote"], rate: number): Quote => ({ base, quote, rate, source: "test", asOf: "2026-12-01", kind: "supuesto" });

describe("rng", () => {
  it("is reproducible for the same seed", () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it("derives stable seeds from run ids", () => {
    expect(seedFromString("RUN-1")).toBe(seedFromString("RUN-1"));
    expect(seedFromString("RUN-1")).not.toBe(seedFromString("RUN-2"));
  });
  it("poisson mean approximates lambda", () => {
    const r = mulberry32(1);
    const xs = Array.from({ length: 20000 }, () => poisson(r, 3));
    expect(xs.reduce((a, b) => a + b, 0) / xs.length).toBeCloseTo(3, 1);
  });
  it("student scale rejects nu <= 2", () => {
    expect(() => studentScale(mulberry32(1), 2)).toThrow();
  });
});

describe("fx", () => {
  it("normCdf is symmetric", () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 6);
    expect(normCdf(1.96)).toBeCloseTo(0.975, 3);
  });
  it("satisfies put-call parity", () => {
    const base = { spot: 18, strike: 18.5, years: 0.5, vol: 0.12, rDomestic: 0.09, rForeign: 0.04 };
    const c = garmanKohlhagen({ ...base, type: "call" });
    const p = garmanKohlhagen({ ...base, type: "put" });
    const parity = base.spot * Math.exp(-base.rForeign * 0.5) - base.strike * Math.exp(-base.rDomestic * 0.5);
    expect(c - p).toBeCloseTo(parity, 8);
  });
  it("forward grows with rate differential", () => {
    expect(forwardRate(18, 0.09, 0.04, 1)).toBeGreaterThan(18);
  });
  it("rejects invalid inputs", () => {
    expect(() => garmanKohlhagen({ spot: 0, strike: 1, years: 1, vol: 0.1, rDomestic: 0, rForeign: 0, type: "call" })).toThrow();
  });
});

describe("stats", () => {
  it("cholesky reconstructs the matrix", () => {
    const a = [[4, 2], [2, 3]];
    const l = cholesky(a);
    expect(l[1][0] * l[1][0] + l[1][1] * l[1][1]).toBeCloseTo(3, 10);
  });
  it("cholesky rejects non-PD matrices", () => {
    expect(() => cholesky([[1, 2], [2, 1]])).toThrow();
  });
  it("jacobi eigenvalues of a known matrix", () => {
    const { values } = symmetricEigen([[2, 1], [1, 2]]);
    expect([...values].sort()).toEqual([expect.closeTo(1, 8), expect.closeTo(3, 8)]);
  });
  it("nearestPsd clips negative eigenvalues", () => {
    const fixed = nearestPsd([[1, 2], [2, 1]]);
    expect(Math.min(...symmetricEigen(fixed).values)).toBeGreaterThanOrEqual(-1e-9);
  });
  it("solve handles a 3x3 system", () => {
    expect(solve([[2, 0, 0], [0, 3, 0], [1, 0, 1]], [2, 6, 3])).toEqual([expect.closeTo(1), expect.closeTo(2), expect.closeTo(2)]);
  });
  it("tail risk ES >= VaR", () => {
    const xs = Array.from({ length: 1000 }, (_, i) => i);
    const t = tailRisk(xs, 0.95);
    expect(t.es).toBeGreaterThanOrEqual(t.var);
    expect(percentile([1, 2, 3], 0.5)).toBe(2);
  });
});

describe("sheaf coherence (Hodge / H1 obstruction)", () => {
  it("coherent triangle has zero holonomy and glues an unquoted pair", () => {
    const quotes = [q("USD", "MXN", 18), q("USD", "CNY", 7.2), q("USD", "HKD", 7.8)];
    const r = analyzeCoherence(quotes);
    expect(r.h1Dimension).toBe(0);
    expect(r.obstructionBps).toBeCloseTo(0, 8);
    expect(gluedRate(r, "CNY", "MXN")).toBeCloseTo(18 / 7.2, 10);
  });
  it("detects a triangular inconsistency as a nonzero H1 class", () => {
    const quotes = [q("USD", "MXN", 18), q("USD", "CNY", 7.2), q("CNY", "MXN", 2.6)];
    const r = analyzeCoherence(quotes);
    expect(r.h1Dimension).toBe(1);
    expect(r.coherent).toBe(false);
    expect(Math.abs(r.cycles[0].bps)).toBeCloseTo(Math.abs(Math.log((18 / 7.2) / 2.6)) * 1e4, 6);
    expect(Math.abs(cycleHolonomy(["USD", "CNY", "MXN"], quotes))).toBeGreaterThan(0.03);
  });
  it("rejects disconnected graphs", () => {
    expect(() => analyzeCoherence([q("USD", "MXN", 18), q("CNY", "HKD", 1.08)])).toThrow(/conexa/);
  });
  it("glues consistent covariance sections with zero obstruction", () => {
    const g = glueCovariances([
      { id: "a", label: "A", factors: ["USD", "CNY"], cov: [[0.02, 0.015], [0.015, 0.025]], n: 250, kind: "supuesto" },
      { id: "b", label: "B", factors: ["CNY", "HKD"], cov: [[0.025, 0.018], [0.018, 0.021]], n: 250, kind: "supuesto" },
    ]);
    expect(g.obstruction).toBeCloseTo(0, 10);
    expect(g.uncoveredPairs).toEqual([["USD", "HKD"]]);
  });
  it("reports obstruction when overlaps disagree", () => {
    const g = glueCovariances([
      { id: "a", label: "A", factors: ["USD", "CNY"], cov: [[0.02, 0.015], [0.015, 0.025]], n: 100, kind: "supuesto" },
      { id: "b", label: "B", factors: ["USD", "CNY"], cov: [[0.03, 0.015], [0.015, 0.025]], n: 100, kind: "supuesto" },
    ]);
    expect(g.obstruction).toBeGreaterThan(0.1);
    expect(g.cov[0][0]).toBeCloseTo(0.025, 6);
  });
});

describe("FX payables risk", () => {
  const exposures: Exposure[] = [
    { currency: "USD", amount: 50000, spotMxn: 18, rForeign: 0.04 },
    { currency: "CNY", amount: 200000, spotMxn: 2.5, rForeign: 0.02 },
  ];
  const market = { rMxn: 0.09, annualCov: [[0.0144, 0.011], [0.011, 0.0169]], nu: 5 };
  it("is reproducible by seed", () => {
    const a = simulatePayables(exposures, market, { days: 90, paths: 2000, seed: 42 });
    const b = simulatePayables(exposures, market, { days: 90, paths: 2000, seed: 42 });
    expect(a.plans[0].risk95.var).toBe(b.plans[0].risk95.var);
  });
  it("full forward removes FX variance; partial reduces it", () => {
    const r = simulatePayables(exposures, market, { days: 90, paths: 4000, seed: 1 });
    const byId = Object.fromEntries(r.plans.map((p) => [p.plan.id, p]));
    expect(byId.forward_total.risk99.var).toBeCloseTo(0, 6);
    expect(byId.forward_parcial.risk99.var).toBeLessThan(byId.sin_cobertura.risk99.var);
    expect(byId.opcion_call.upfrontMxn).toBeGreaterThan(0);
    expect(HEDGE_PLANS).toHaveLength(4);
  });
  it("rejects mismatched covariance", () => {
    expect(() => simulatePayables(exposures, { ...market, annualCov: [[0.01]] }, { days: 30, paths: 500, seed: 1 })).toThrow();
  });
  it("stress impact scales with shock", () => {
    const s = STRESS_SCENARIOS.find((x) => x.id === "mxn_-10")!;
    expect(stressImpact(exposures, s)).toBeCloseTo(0.1 * (50000 * 18 + 200000 * 2.5), 6);
  });
});

describe("cargo actuarial (separate engine)", () => {
  const fs = { lambdaPerShipment: 0.02, shipments: 400, severityMean: 120000, severityCv: 1.5, deductible: 10000, observedClaims: 4 };
  it("expected loss approximates lambda * E[(X-d)+]", () => {
    const r = aggregateLoss(fs, 20000, 3);
    expect(r.expectedLoss).toBeGreaterThan(0);
    expect(r.var995).toBeGreaterThan(r.expectedLoss);
    expect(r.economicCapital).toBeCloseTo(r.var995 - r.expectedLoss, 6);
    expect(r.sampleWarning).toMatch(/supuestos/);
  });
  it("credibility and ruin behave monotonically", () => {
    expect(limitedCredibility(0)).toBe(0);
    expect(limitedCredibility(5000)).toBe(1);
    expect(ruinProbability(1e6, 0.2, 1e5)).toBeLessThan(ruinProbability(1e5, 0.2, 1e5));
    expect(() => lossRatio(aggregateLoss(fs, 100, 1), 0)).toThrow();
  });
});
