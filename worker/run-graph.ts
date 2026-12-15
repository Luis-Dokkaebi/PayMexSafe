/**
 * Ejecuta una corrida LangGraph completa del expediente demo y guarda evidencia en
 * docs/evidence/langgraph-run.json. Uso: npm run graph:run -- [RUN-ID] [revisor]
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { Command } from "@langchain/langgraph";
import { AGENTS } from "../src/lib/agents/catalog";
import { seedFromString } from "../src/lib/math/rng";
import { buildGraph, type RecordedOutput } from "./graph";

async function main(): Promise<void> {
  const runId = process.argv[2] ?? "RUN-LG-DEMO-0001";
  const reviewer = process.argv[3] ?? "revisor-demo (aprobación de prueba)";
  const seed = seedFromString(runId);
  const graph = buildGraph();
  const config = { configurable: { thread_id: runId }, recursionLimit: 400 };
  const started = Date.now();
  await graph.invoke({ runId, seed }, config);
  const interrupts: unknown[] = [];
  for (let guard = 0; guard < 10; guard += 1) {
    const snapshot = await graph.getState(config);
    const pending = snapshot.tasks.flatMap((t) => t.interrupts ?? []);
    if (pending.length === 0) break;
    interrupts.push(...pending.map((p) => p.value));
    await graph.invoke(new Command({ resume: { approved: true, reviewer } }), config);
  }
  const final = await graph.getState(config);
  let checkpoints = 0;
  for await (const _ of graph.getStateHistory(config)) checkpoints += 1;
  const outputs = (final.values.outputs ?? {}) as Record<string, RecordedOutput>;
  const report = {
    mode: "SIMULACIÓN (LangGraph real, datos demo, sin LLM)",
    runId,
    seed,
    startedAt: new Date(started).toISOString(),
    wallClockMs: Date.now() - started,
    agentsRegistered: AGENTS.length,
    agentsExecuted: Object.keys(outputs).length,
    checkpoints,
    interrupts,
    warnings: Object.values(outputs).filter((o) => o.warning).map((o) => ({ agentId: o.agentId, warning: o.warning })),
    outputs: Object.fromEntries(Object.entries(outputs).map(([slug, o]) => [o.agentId, { slug, summary: o.summary, evidence: o.evidence }])),
  };
  mkdirSync("docs/evidence", { recursive: true });
  writeFileSync("docs/evidence/langgraph-run.json", `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${report.agentsExecuted}/${report.agentsRegistered} agentes, ${checkpoints} checkpoints, ${interrupts.length} interrupción(es) humanas, ${report.warnings.length} advertencias\n`);
  if (report.agentsExecuted !== AGENTS.length) process.exitCode = 1;
}

main().catch((err: unknown) => {
  process.stderr.write(`Error en la corrida LangGraph: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 1;
});
