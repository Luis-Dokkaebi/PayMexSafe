import { describe, expect, it } from "vitest";
import { FX_DEFAULTS, FxFormSchema } from "./fx-form";

describe("formulario FX", () => {
  it("acepta los valores por defecto", () => {
    expect(FxFormSchema.safeParse(FX_DEFAULTS).success).toBe(true);
  });
  it("rechaza importes negativos y plazos fuera de rango", () => {
    expect(FxFormSchema.safeParse({ ...FX_DEFAULTS, amount: -1 }).success).toBe(false);
    expect(FxFormSchema.safeParse({ ...FX_DEFAULTS, days: 0 }).success).toBe(false);
    expect(FxFormSchema.safeParse({ ...FX_DEFAULTS, days: 1000 }).success).toBe(false);
  });
});
