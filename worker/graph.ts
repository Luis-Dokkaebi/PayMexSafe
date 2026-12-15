/**
 * Orquestación LangGraph de los 137 agentes.
 * - Un nodo por agente; aristas de unión (join) por dependencias: un nodo corre solo
 *   cuando TODAS sus dependencias terminaron.
 * - Estado tipado compartido con reductores (outputs, bitácora).
 * - Checkpointer (MemorySaver aquí; PostgresSaver sobre Supabase en producción).
 * - Human-in-the-loop con interrupt() en el gestor de aprobaciones.
 * - Reintentos con tope por nodo (retryPolicy).
 * Ningún nodo llama a un LLM: los agentes tipo «llm» no tienen modelo configurado.
 */
import { Annotation, END, interrupt, MemorySaver, START, StateGraph } from "@langchain/langgraph";
import { AGENTS, type AgentDefinition } from "../src/lib/agents/catalog";
import { seedFromString } from "../src/lib/math/rng";
import { runTask, type TaskOutput } from "../src/lib/sim/tasks";

export interface RecordedOutput extends TaskOutput {
  agentId: string;
  evidence: string;
  at: string;
}

export const RunState = Annotation.Root({
  runId: Annotation<string>(),
  seed: Annotation<number>(),
  outputs: Annotation<Record<string, RecordedOutput>>({
    reducer: (a, b) => ({ ...a, ...b }),
    default: () => ({}),
  }),
  log: Annotation<string[]>({
    reducer: (a, b) => a.concat(b),
    default: () => [],
  }),
});

type State = typeof RunState.State;

export interface ApprovalDecision {
  approved: boolean;
  reviewer: string;
}

function evidenceHash(runId: string, agent: AgentDefinition, out: TaskOutput): string {
  return seedFromString(`${runId}|${agent.id}|${JSON.stringify(out)}`).toString(16).padStart(8, "0");
}

function agentNode(agent: AgentDefinition) {
  return async (state: State): Promise<Partial<State>> => {
    const ctx = Object.fromEntries(Object.entries(state.outputs).map(([slug, o]) => [slug, o]));
    const out = runTask(agent, ctx, state.seed);
    if (!out.summary) throw new Error(`${agent.id} sin salida`);
    if (out.needsApproval) {
      const decision = interrupt({ agentId: agent.id, name: agent.name, summary: out.summary }) as ApprovalDecision;
      if (!decision?.approved) throw new Error(`${agent.id} rechazado por ${decision?.reviewer ?? "revisor"}`);
      out.summary = `${out.summary} Aprobado por ${decision.reviewer}.`;
    }
    const recorded: RecordedOutput = { ...out, agentId: agent.id, evidence: evidenceHash(state.runId, agent, out), at: new Date().toISOString() };
    return {
      outputs: { [agent.slug]: recorded },
      log: [`${agent.id} ${out.warning ? "ADVERTENCIA" : "OK"} ${agent.name}`],
    };
  };
}

export function buildGraph(checkpointer = new MemorySaver()) {
  const g = new StateGraph(RunState) as unknown as StateGraph<typeof RunState.spec, State, Partial<State>, string>;
  AGENTS.forEach((a) => g.addNode(a.id, agentNode(a), { retryPolicy: { maxAttempts: 3 } }));
  AGENTS.forEach((a) => {
    const deps = a.dependencies.map((d) => d.id);
    if (deps.length === 0) g.addEdge(START, a.id);
    else if (deps.length === 1) g.addEdge(deps[0], a.id);
    else g.addEdge(deps, a.id);
    if (a.dependents.length === 0) g.addEdge(a.id, END);
  });
  return g.compile({ checkpointer });
}
