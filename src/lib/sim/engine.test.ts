import { describe, expect, it } from "vitest";
import { AGENTS } from "../agents/catalog";
import { counters, createRun, decide, runToCompletion, step, tick } from "./engine";

describe("motor de simulación", () => {
  it("arranca solo agentes sin dependencias pendientes", () => {
    const s = createRun("RUN-TEST", 7);
    const running = Object.entries(s.agents).filter(([, r]) => r.status === "ejecutando").map(([id]) => id);
    expect(running).toEqual(["AG-001"]);
  });
  it("tick no muta el estado anterior", () => {
    const s = createRun("RUN-TEST", 7);
    const n = tick(s, 30);
    expect(s.t).toBe(0);
    expect(n.t).toBe(30);
  });
  it("se bloquea en la aprobación humana hasta decidir", () => {
    let s = createRun("RUN-HITL", 11);
    for (let i = 0; i < 2000 && !s.approvals.length; i += 1) s = step(s);
    expect(counters(s).blocked).toBe(1);
    const t = s.t;
    s = tick(s, 5000);
    expect(s.done).toBe(false);
    expect(s.approvals[0].status).toBe("pendiente");
    s = decide(s, s.approvals[0].agentId, true, "revisor");
    expect(s.approvals[0].status).toBe("aprobada");
    expect(s.t).toBeGreaterThan(t);
  });
  it("completa los 137 agentes con salida y evidencia, de forma reproducible", () => {
    const a = runToCompletion(createRun("RUN-FULL", 2026));
    const b = runToCompletion(createRun("RUN-FULL", 2026));
    expect(a.done).toBe(true);
    const c = counters(a);
    expect(c.completed).toBe(AGENTS.length);
    expect(c.evidence).toBe(AGENTS.length);
    Object.values(a.agents).forEach((r) => expect(r.output?.summary).toBeTruthy());
    expect(a.t).toBe(b.t);
    expect(a.events.length).toBe(b.events.length);
    // Experiencia larga: entre 10 y 20 minutos de reloj simulado a 1x.
    expect(a.t).toBeGreaterThan(600);
    expect(a.t).toBeLessThan(1200);
  });
  it("registra reintentos y advertencias reales", () => {
    const s = runToCompletion(createRun("RUN-FULL", 2026));
    expect(s.events.some((e) => e.type === "advertencia" && /pb/.test(e.message))).toBe(true);
    expect(counters(s).warnings).toBeGreaterThan(0);
  });
  it("rechazar detiene el flujo dependiente", () => {
    let s = createRun("RUN-REJ", 3);
    for (let i = 0; i < 2000 && !s.approvals.length; i += 1) s = step(s);
    s = decide(s, s.approvals[0].agentId, false, "revisor");
    s = tick(s, 10000);
    expect(s.done).toBe(false);
    expect(() => decide(s, "AG-001", true, "x")).toThrow();
  });
});
