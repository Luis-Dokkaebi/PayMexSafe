/**
 * Motor de simulación de eventos discretos para la Sala de agentes (modo SIMULACIÓN).
 * Función pura: tick(estado, dt) ⇒ nuevo estado. Misma semilla ⇒ misma ejecución.
 * Reglas: dependencias antes de ejecutar, concurrencia limitada, reintentos con tope,
 * validación posterior y ninguna transición a «completado» sin salida y evidencia.
 */
import { AGENTS, AGENT_BY_ID, type AgentDefinition } from "../agents/catalog";
import { mulberry32, seedFromString } from "../math/rng";
import { runTask, type TaskOutput } from "./tasks";

export type AgentStatus =
  | "pendiente"
  | "en_cola"
  | "ejecutando"
  | "validando"
  | "completado"
  | "advertencia"
  | "error"
  | "bloqueado_aprobacion";

export const STATUS_LABEL: Record<AgentStatus, string> = {
  pendiente: "Pendiente",
  en_cola: "En cola",
  ejecutando: "Ejecutando",
  validando: "Validando",
  completado: "Completado",
  advertencia: "Advertencia",
  error: "Error",
  bloqueado_aprobacion: "Bloqueado por aprobación",
};

export type EventType = "cola" | "inicio" | "validacion" | "completado" | "advertencia" | "error" | "reintento" | "aprobacion_solicitada" | "aprobado" | "rechazado" | "checkpoint" | "fin";

export interface SimEvent {
  seq: number;
  t: number;
  agentId: string | null;
  type: EventType;
  message: string;
}

export interface AgentRun {
  status: AgentStatus;
  attempts: number;
  queuedAt: number | null;
  startedAt: number | null;
  phaseEndsAt: number | null;
  finishedAt: number | null;
  output: TaskOutput | null;
  evidenceHash: string | null;
}

export interface Approval {
  agentId: string;
  status: "pendiente" | "aprobada" | "rechazada";
  requestedAt: number;
  decidedAt: number | null;
  reviewer: string | null;
}

export interface SimState {
  runId: string;
  seed: number;
  mode: "SIMULACIÓN";
  t: number;
  workers: number;
  agents: Record<string, AgentRun>;
  events: SimEvent[];
  approvals: Approval[];
  checkpoints: number;
  done: boolean;
  plannedSeconds: Record<string, number>;
  failFirstAttempt: string[];
}

export const MAX_ATTEMPTS = 3;
export const DEFAULT_WORKERS = 4;
const RETRY_BACKOFF_SEC = 8;
const VALIDATION_SEC = 3;
const CHECKPOINT_EVERY = 10;
const TRANSIENT_FAILURE_RATE = 0.05;

/** Peso de duración por agente (tareas pesadas). */
const HEAVY: Record<string, number> = {
  ocr_engine: 5, layout: 3, monte_carlo: 6, fx_scenarios: 4, var_es: 2, descent: 3, cohomology: 2,
  local_cov: 2, hedge_comparator: 3, capital: 3, backtest: 3, route_planner: 2, landed_cost: 2,
};

function hash(text: string): string {
  return seedFromString(text).toString(16).padStart(8, "0");
}

export function createRun(runId: string, seed: number = seedFromString(runId), workers = DEFAULT_WORKERS): SimState {
  const rng = mulberry32(seed);
  const plannedSeconds: Record<string, number> = {};
  const failFirstAttempt: string[] = [];
  AGENTS.forEach((a) => {
    plannedSeconds[a.id] = Math.round(a.baseLatencySec * (HEAVY[a.slug] ?? 1) * (0.7 + rng() * 0.9));
    if (rng() < TRANSIENT_FAILURE_RATE && a.kind !== "humano_en_ciclo") failFirstAttempt.push(a.id);
  });
  const agents: Record<string, AgentRun> = {};
  AGENTS.forEach((a) => {
    agents[a.id] = { status: "pendiente", attempts: 0, queuedAt: null, startedAt: null, phaseEndsAt: null, finishedAt: null, output: null, evidenceHash: null };
  });
  const state: SimState = {
    runId, seed, mode: "SIMULACIÓN", t: 0, workers, agents, events: [], approvals: [], checkpoints: 0, done: false, plannedSeconds, failFirstAttempt,
  };
  log(state, null, "checkpoint", `Ejecución ${runId} creada con semilla ${seed}`);
  return schedule(state);
}

function log(state: SimState, agentId: string | null, type: EventType, message: string): void {
  state.events.push({ seq: state.events.length, t: state.t, agentId, type, message });
}

const isDone = (r: AgentRun) => r.status === "completado" || r.status === "advertencia";

function depsSatisfied(state: SimState, agent: AgentDefinition): boolean {
  return agent.dependencies.every((d) => isDone(state.agents[d.id]));
}

function outputsOf(state: SimState): Record<string, TaskOutput> {
  const ctx: Record<string, TaskOutput> = {};
  AGENTS.forEach((a) => {
    const out = state.agents[a.id].output;
    if (out && isDone(state.agents[a.id])) ctx[a.slug] = out;
  });
  return ctx;
}

/** Encola agentes listos y arranca los que caben en los workers. */
function schedule(state: SimState): SimState {
  AGENTS.forEach((a) => {
    const run = state.agents[a.id];
    if (run.status === "pendiente" && depsSatisfied(state, a)) {
      run.status = "en_cola";
      run.queuedAt = state.t;
      log(state, a.id, "cola", `${a.name} en cola`);
    }
  });
  const busy = () => AGENTS.filter((a) => ["ejecutando", "validando"].includes(state.agents[a.id].status)).length;
  const queued = AGENTS.filter((a) => state.agents[a.id].status === "en_cola").sort(
    (x, y) => (state.agents[x.id].queuedAt ?? 0) - (state.agents[y.id].queuedAt ?? 0) || x.stage - y.stage,
  );
  for (const a of queued) {
    if (busy() >= state.workers) break;
    const run = state.agents[a.id];
    run.status = "ejecutando";
    run.attempts += 1;
    run.startedAt = state.t;
    run.phaseEndsAt = state.t + state.plannedSeconds[a.id];
    log(state, a.id, "inicio", `${a.name} inicia (intento ${run.attempts})`);
  }
  const allSettled = AGENTS.every((a) => isDone(state.agents[a.id]));
  if (allSettled && !state.done) {
    state.done = true;
    log(state, null, "fin", `Ejecución completa: ${AGENTS.length} agentes con salida y evidencia`);
  }
  return state;
}

function finishExecution(state: SimState, a: AgentDefinition): void {
  const run = state.agents[a.id];
  if (run.attempts === 1 && state.failFirstAttempt.includes(a.id)) {
    run.status = "error";
    run.phaseEndsAt = state.t + RETRY_BACKOFF_SEC;
    log(state, a.id, "error", `${a.name}: timeout simulado en intento 1; reintento en ${RETRY_BACKOFF_SEC}s`);
    return;
  }
  const output = runTask(a, outputsOf(state), state.seed);
  if (!output.summary) {
    run.status = "error";
    run.phaseEndsAt = null;
    log(state, a.id, "error", `${a.name} no produjo salida: no puede completarse`);
    return;
  }
  run.output = output;
  run.evidenceHash = hash(`${state.runId}|${a.id}|${JSON.stringify(output)}`);
  if (output.needsApproval) {
    run.status = "bloqueado_aprobacion";
    run.phaseEndsAt = null;
    state.approvals.push({ agentId: a.id, status: "pendiente", requestedAt: state.t, decidedAt: null, reviewer: null });
    log(state, a.id, "aprobacion_solicitada", `${a.name}: requiere aprobación humana`);
    return;
  }
  run.status = "validando";
  run.phaseEndsAt = state.t + VALIDATION_SEC;
  log(state, a.id, "validacion", `${a.name}: validando salida (evidencia ${run.evidenceHash})`);
}

function finishValidation(state: SimState, a: AgentDefinition): void {
  const run = state.agents[a.id];
  run.finishedAt = state.t;
  run.phaseEndsAt = null;
  if (run.output?.warning) {
    run.status = "advertencia";
    log(state, a.id, "advertencia", `${a.name}: ${run.output.warning}`);
  } else {
    run.status = "completado";
    log(state, a.id, "completado", `${a.name}: ${run.output?.summary ?? ""}`);
  }
  const finished = AGENTS.filter((x) => isDone(state.agents[x.id])).length;
  if (finished % CHECKPOINT_EVERY === 0) {
    state.checkpoints += 1;
    log(state, null, "checkpoint", `Checkpoint ${state.checkpoints}: ${finished} agentes completados`);
  }
}

function retry(state: SimState, a: AgentDefinition): void {
  const run = state.agents[a.id];
  if (run.attempts >= MAX_ATTEMPTS) {
    run.phaseEndsAt = null;
    log(state, a.id, "error", `${a.name}: agotó ${MAX_ATTEMPTS} intentos`);
    return;
  }
  run.status = "en_cola";
  run.queuedAt = state.t;
  log(state, a.id, "reintento", `${a.name}: reintento ${run.attempts + 1}`);
}

function nextEventTime(state: SimState): number | null {
  let next: number | null = null;
  AGENTS.forEach((a) => {
    const r = state.agents[a.id];
    if (r.phaseEndsAt !== null && ["ejecutando", "validando", "error"].includes(r.status)) {
      next = next === null ? r.phaseEndsAt : Math.min(next, r.phaseEndsAt);
    }
  });
  return next;
}

/** Avanza la simulación dt segundos. No modifica el estado recibido. */
export function tick(prev: SimState, dt: number): SimState {
  if (dt < 0) throw new Error("dt debe ser ≥ 0");
  const state: SimState = structuredClone(prev);
  const target = state.t + dt;
  for (;;) {
    const next = nextEventTime(state);
    if (next === null || next > target) break;
    state.t = next;
    AGENTS.forEach((a) => {
      const r = state.agents[a.id];
      if (r.phaseEndsAt !== state.t) return;
      if (r.status === "ejecutando") finishExecution(state, a);
      else if (r.status === "validando") finishValidation(state, a);
      else if (r.status === "error") retry(state, a);
    });
    schedule(state);
  }
  state.t = target;
  return state;
}

/** Avanza hasta el siguiente evento (modo paso a paso). */
export function step(prev: SimState): SimState {
  const next = nextEventTime(prev);
  return next === null ? prev : tick(prev, next - prev.t);
}

/** Registra una decisión humana. Rechazar deja el agente en error con bitácora. */
export function decide(prev: SimState, agentId: string, approve: boolean, reviewer: string): SimState {
  const state: SimState = structuredClone(prev);
  const approval = state.approvals.find((x) => x.agentId === agentId && x.status === "pendiente");
  const run = state.agents[agentId];
  if (!approval || run.status !== "bloqueado_aprobacion") throw new Error("No hay aprobación pendiente para ese agente");
  approval.status = approve ? "aprobada" : "rechazada";
  approval.decidedAt = state.t;
  approval.reviewer = reviewer;
  const name = AGENT_BY_ID.get(agentId)?.name ?? agentId;
  if (approve) {
    run.status = "validando";
    run.phaseEndsAt = state.t + VALIDATION_SEC;
    log(state, agentId, "aprobado", `${name}: aprobado por ${reviewer}`);
  } else {
    run.status = "error";
    run.phaseEndsAt = null;
    log(state, agentId, "rechazado", `${name}: rechazado por ${reviewer}; el flujo dependiente se detiene`);
  }
  return schedule(state);
}

export interface Counters {
  registered: number;
  active: number;
  completed: number;
  pending: number;
  blocked: number;
  errors: number;
  warnings: number;
  evidence: number;
  waiting: number;
}

export function counters(state: SimState): Counters {
  const runs = Object.values(state.agents);
  const count = (...s: AgentStatus[]) => runs.filter((r) => s.includes(r.status)).length;
  return {
    registered: runs.length,
    active: count("ejecutando", "validando"),
    completed: count("completado", "advertencia"),
    pending: count("pendiente"),
    waiting: count("en_cola"),
    blocked: count("bloqueado_aprobacion"),
    errors: count("error"),
    warnings: count("advertencia"),
    evidence: runs.filter((r) => r.evidenceHash).length,
  };
}

/** Etapa más avanzada con algún agente activo o, si no hay, la última con completados. */
export function currentStage(state: SimState): number {
  const active = AGENTS.filter((a) => ["ejecutando", "validando", "bloqueado_aprobacion"].includes(state.agents[a.id].status));
  if (active.length > 0) return Math.min(...active.map((a) => a.stage));
  const done = AGENTS.filter((a) => isDone(state.agents[a.id]));
  return done.length > 0 ? Math.max(...done.map((a) => a.stage)) : 1;
}

/** Ejecuta sin interfaz hasta terminar, aprobando automáticamente (solo pruebas/worker). */
export function runToCompletion(state: SimState, reviewer = "revisor-demo", maxSeconds = 20_000): SimState {
  let s = state;
  while (!s.done && s.t < maxSeconds) {
    const pending = s.approvals.find((a) => a.status === "pendiente");
    if (pending) {
      s = decide(s, pending.agentId, true, reviewer);
      continue;
    }
    const before = s.t;
    s = step(s);
    if (s.t === before && !s.approvals.some((a) => a.status === "pendiente")) break;
  }
  return s;
}
