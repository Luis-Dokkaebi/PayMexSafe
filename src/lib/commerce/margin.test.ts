import { describe, expect, it } from "vitest";
import { unitMargin, WALLET_EXAMPLE } from "./margin";

describe("margen unitario", () => {
  it("incluye aranceles, comisión y marketing (no solo 300 − 10)", () => {
    const r = unitMargin(WALLET_EXAMPLE);
    expect(r.landedCost).toBeCloseTo(16 * 1.208, 6);
    expect(r.totalCost).toBeCloseTo(16 * 1.208 + 54 + 45, 6);
    expect(r.margin).toBeLessThan(290);
    expect(r.marginPct).toBeGreaterThan(0);
  });
  it("rechaza precio de venta no positivo", () => {
    expect(() => unitMargin({ ...WALLET_EXAMPLE, salePriceMxn: 0 })).toThrow();
  });
});
