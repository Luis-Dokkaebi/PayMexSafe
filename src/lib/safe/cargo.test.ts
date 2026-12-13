import { describe, expect, it } from "vitest";
import { assessCargo, CargoSchema, CARGO_DOCUMENTS } from "./cargo";

const base = { goods: "Carteras", valueMxn: 1_500_000, origin: "Shenzhen", destination: "Guadalajara", transport: "maritimo" as const, incoterm: "FOB" as const, documents: [] };

describe("seguro de carga", () => {
  it("FOB: el comprador asume el riesgo en tránsito y necesita seguro propio", () => {
    const r = assessCargo(base);
    expect(r.needsOwnInsurance).toBe(true);
    expect(r.status).toBe("borrador");
    expect(r.missingDocuments).toHaveLength(3);
  });
  it("CIF: el vendedor contrata seguro mínimo", () => {
    expect(assessCargo({ ...base, incoterm: "CIF" }).needsOwnInsurance).toBe(false);
  });
  it("con documentos básicos queda lista para enviar (sin emitir póliza)", () => {
    expect(assessCargo({ ...base, documents: [...CARGO_DOCUMENTS.slice(0, 3)] }).status).toBe("lista_para_enviar");
  });
  it("valida entradas", () => {
    expect(CargoSchema.safeParse({ ...base, valueMxn: 0 }).success).toBe(false);
  });
});
