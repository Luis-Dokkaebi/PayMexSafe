import { describe, expect, it } from "vitest";
import { AGENTS, DOMAIN_SUMMARY, EDGES, EXPECTED_AGENT_COUNT, topologicalOrder } from "./catalog";
import { STAGES } from "./stages";

describe("catálogo de agentes", () => {
  it("tiene exactamente 137 agentes AG-001…AG-137", () => {
    expect(AGENTS).toHaveLength(EXPECTED_AGENT_COUNT);
    expect(AGENTS[0].id).toBe("AG-001");
    expect(AGENTS[136].id).toBe("AG-137");
    expect(new Set(AGENTS.map((a) => a.id)).size).toBe(137);
  });
  it("la suma por dominio es 137", () => {
    expect(DOMAIN_SUMMARY.reduce((s, d) => s + d.count, 0)).toBe(137);
  });
  it("es un DAG (orden topológico completo)", () => {
    expect(topologicalOrder()).toHaveLength(137);
  });
  it("todo agente salvo el orquestador tiene dependencias y entradas/salidas", () => {
    AGENTS.forEach((a) => {
      expect(a.inputs.length).toBeGreaterThan(0);
      expect(a.outputs.length).toBeGreaterThan(0);
      if (a.slug !== "orchestrator") expect(a.dependencies.length).toBeGreaterThan(0);
    });
  });
  it("cada etapa tiene al menos un agente", () => {
    STAGES.forEach((s) => expect(AGENTS.some((a) => a.stage === s.n)).toBe(true));
  });
  it("las aristas tipadas apuntan a agentes existentes", () => {
    const ids = new Set(AGENTS.map((a) => a.id));
    EDGES.forEach((e) => {
      expect(ids.has(e.from) && ids.has(e.to)).toBe(true);
    });
    expect(new Set(EDGES.map((e) => e.type))).toEqual(new Set(["datos", "control", "validacion", "evidencia", "aprobacion", "dependencia"]));
  });
  it("los agentes LLM declaran modelo no configurado", () => {
    AGENTS.filter((a) => a.kind === "llm").forEach((a) => expect(a.model).toBe("no configurado"));
  });
  it("ningún agente puede cambiar sus permisos", () => {
    AGENTS.forEach((a) => expect(a.policy.join(" ")).toMatch(/No puede cambiar sus propios permisos/));
  });
});
