import { describe, expect, it } from "vitest";
import { SolutionRequestSchema } from "./solution";

const ok = { company: "Mi Pyme", email: "contacto@example.com", services: ["agentes"], description: "Queremos automatizar facturas", consent: true };

describe("solicitud Pay Mex Solution", () => {
  it("acepta una solicitud válida", () => {
    expect(SolutionRequestSchema.safeParse(ok).success).toBe(true);
  });
  it("exige consentimiento, correo válido y servicio conocido", () => {
    expect(SolutionRequestSchema.safeParse({ ...ok, consent: false }).success).toBe(false);
    expect(SolutionRequestSchema.safeParse({ ...ok, email: "x" }).success).toBe(false);
    expect(SolutionRequestSchema.safeParse({ ...ok, services: ["hack"] }).success).toBe(false);
  });
  it("rechaza bots que llenan el honeypot", () => {
    expect(SolutionRequestSchema.safeParse({ ...ok, website: "spam" }).success).toBe(false);
  });
});
