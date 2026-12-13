import { describe, expect, it } from "vitest";
import { backtestVar, kupiecLR, syntheticReturns } from "./backtest";

describe("backtesting", () => {
  it("Kupiec es ~0 cuando las excepciones igualan lo esperado", () => {
    expect(kupiecLR(10, 1000, 0.01)).toBeCloseTo(0, 6);
    expect(kupiecLR(30, 1000, 0.01)).toBeGreaterThan(3.841);
  });
  it("con colas pesadas el VaR normal tiene más excepciones que el histórico", () => {
    const r = syntheticReturns(2500, 0.007, 3.5, 11);
    const [normal, hist] = backtestVar(r);
    expect(normal.exceptions).toBeGreaterThan(hist.exceptions);
  });
  it("rechaza series cortas", () => {
    expect(() => backtestVar([0.1, 0.2], 250)).toThrow();
  });
});
