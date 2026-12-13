import { describe, expect, it } from "vitest";
import { Command } from "@langchain/langgraph";
import { buildGraph } from "./graph";

describe("LangGraph de 137 agentes", () => {
  it("se detiene en la aprobación humana y reanuda desde el checkpoint", async () => {
    const graph = buildGraph();
    const config = { configurable: { thread_id: "RUN-TEST-LG" }, recursionLimit: 400 };
    await graph.invoke({ runId: "RUN-TEST-LG", seed: 99 }, config);
    const paused = await graph.getState(config);
    const interrupts = paused.tasks.flatMap((t) => t.interrupts ?? []);
    expect(interrupts).toHaveLength(1);
    expect(Object.keys(paused.values.outputs).length).toBeLessThan(137);
    await graph.invoke(new Command({ resume: { approved: true, reviewer: "test" } }), config);
    const done = await graph.getState(config);
    expect(Object.keys(done.values.outputs)).toHaveLength(137);
    expect(done.next).toEqual([]);
  }, 60_000);
});
