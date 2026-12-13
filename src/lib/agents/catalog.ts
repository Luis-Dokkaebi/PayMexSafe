/**
 * Catálogo de 137 agentes AG-001…AG-137 construido desde catalog-data.ts.
 * Las fichas se derivan de forma determinista: mismas filas ⇒ mismas fichas.
 */
import { DOMAINS, type AgentKind } from "./catalog-data";
import { STAGES } from "./stages";

export type EdgeType = "datos" | "control" | "dependencia" | "evidencia" | "validacion" | "aprobacion";

export interface Dependency {
  id: string;
  type: EdgeType;
}

export interface AgentVersion {
  version: string;
  date: string;
  change: string;
  rollbackTo: string | null;
}

export interface AgentDefinition {
  id: string;
  slug: string;
  name: string;
  domain: string;
  domainName: string;
  color: string;
  objective: string;
  description: string;
  kind: AgentKind;
  stage: number;
  inputs: { name: string; format: string }[];
  outputs: { name: string; format: string }[];
  dependencies: Dependency[];
  dependents: string[];
  tools: string[];
  model: string;
  policy: string[];
  dataSource: string;
  evidence: string;
  qualityMetric: string;
  acceptanceTests: string[];
  humanOwner: string;
  promptVersion: string;
  policyVersion: string;
  history: AgentVersion[];
  /** Latencia base estimada para la simulación demo (segundos). */
  baseLatencySec: number;
}

export const EXPECTED_AGENT_COUNT = 137;

const PREFIX: Record<string, EdgeType> = { d: "datos", c: "control", v: "validacion", e: "evidencia", a: "aprobacion", p: "dependencia" };

const TOOLS: Record<AgentKind, string[]> = {
  orquestador: ["LangGraph StateGraph", "checkpointer", "cola de tareas"],
  reglas: ["motor de reglas", "validador Zod"],
  determinista: ["funciones puras TypeScript", "validador Zod"],
  cuantitativo: ["motor cuantitativo src/lib/math", "RNG con semilla"],
  llm: ["LLM (no configurado)", "plantilla de prompt versionada", "verificador de afirmaciones"],
  humano_en_ciclo: ["centro de aprobaciones", "interrupt() de LangGraph"],
};

const MODEL: Record<AgentKind, string> = {
  orquestador: "no aplica (orquestación determinista)",
  reglas: "no aplica (reglas)",
  determinista: "no aplica (determinista)",
  cuantitativo: "no aplica (modelo cuantitativo)",
  llm: "no configurado",
  humano_en_ciclo: "no aplica (decisión humana)",
};

const LATENCY: Record<AgentKind, number> = {
  orquestador: 6, reglas: 9, determinista: 7, cuantitativo: 26, llm: 18, humano_en_ciclo: 12,
};

const QUALITY: Record<AgentKind, string> = {
  orquestador: "transiciones válidas / transiciones totales",
  reglas: "falsos positivos y falsos negativos sobre casos etiquetados",
  determinista: "coincidencia exacta contra casos dorados",
  cuantitativo: "error vs solución cerrada y estabilidad por semilla",
  llm: "tasa de aprobación humana y afirmaciones bloqueadas",
  humano_en_ciclo: "tiempo de respuesta y decisiones con evidencia",
};

const COMMON_POLICY = [
  "No puede cambiar sus propios permisos, límites de riesgo, políticas de compliance ni código de producción.",
  "No puede declararse completado sin salida y evidencia registrada.",
  "Los datos demo nunca se mezclan con staging ni producción.",
];

const KIND_POLICY: Record<AgentKind, string> = {
  orquestador: "Máximo 2 reintentos por tarea; timeout por agente; idempotencia por clave de tarea.",
  reglas: "Ante duda, escalar a revisión humana en vez de aprobar.",
  determinista: "Mismas entradas producen la misma salida.",
  cuantitativo: "Toda cifra reporta supuestos, semilla y tipo de dato (histórico, supuesto, estimación, sintético).",
  llm: "Solo borradores; un humano aprueba antes de publicar o enviar. Sin datos personales en el prompt.",
  humano_en_ciclo: "Solo personas con rol autorizado pueden aprobar; la decisión queda en bitácora.",
};

function slugIndex(): Map<string, string> {
  const map = new Map<string, string>();
  let n = 0;
  DOMAINS.forEach((d) =>
    d.rows.forEach(([slug]) => {
      n += 1;
      if (map.has(slug)) throw new Error(`Slug duplicado: ${slug}`);
      map.set(slug, `AG-${String(n).padStart(3, "0")}`);
    }),
  );
  return map;
}

function parseDep(raw: string, ids: Map<string, string>, owner: string): Dependency {
  const [prefix, slug] = raw.includes(":") ? raw.split(":") : ["d", raw];
  const id = ids.get(slug);
  if (!id) throw new Error(`Dependencia desconocida ${raw} en ${owner}`);
  const type = PREFIX[prefix];
  if (!type) throw new Error(`Tipo de arista desconocido ${prefix} en ${owner}`);
  return { id, type };
}

function build(): AgentDefinition[] {
  const ids = slugIndex();
  const agents: AgentDefinition[] = DOMAINS.flatMap((d) =>
    d.rows.map(([slug, name, objective, kind, stage, inputs, outputs, deps]) => {
      const id = ids.get(slug) as string;
      const stageName = STAGES.find((s) => s.n === stage)?.name ?? "";
      return {
        id,
        slug,
        name,
        domain: d.code,
        domainName: d.name,
        color: d.color,
        objective,
        description: `${objective}. Participa en la etapa ${stage} (${stageName}). Recibe ${inputs.join(", ")} y entrega ${outputs.join(", ")}.`,
        kind,
        stage,
        inputs: inputs.map((n) => ({ name: n, format: "JSON validado con Zod" })),
        outputs: outputs.map((n) => ({ name: n, format: "JSON + hash de evidencia" })),
        dependencies: deps.map((raw) => parseDep(raw, ids, slug)),
        dependents: [],
        tools: TOOLS[kind],
        model: MODEL[kind],
        policy: [KIND_POLICY[kind], ...COMMON_POLICY],
        dataSource: "Expediente demo sintético (sin datos reales de clientes)",
        evidence: "Hash FNV-1a de entradas y salidas por ejecución, guardado en agent_events",
        qualityMetric: QUALITY[kind],
        acceptanceTests: [
          ...outputs.map((o) => `Produce «${o}» no vacío y con esquema válido`),
          "Registra evidencia con hash y timestamp",
          "Resultado idéntico con la misma semilla",
        ],
        humanOwner: d.owner,
        promptVersion: kind === "llm" ? "prompt v0.1.0 (borrador, sin modelo conectado)" : "no aplica",
        policyVersion: "pol-1.0.0",
        history: [{ version: "1.0.0", date: "2026-12-13", change: "Alta inicial en el catálogo", rollbackTo: null }],
        baseLatencySec: LATENCY[kind],
      };
    }),
  );
  const byId = new Map(agents.map((a) => [a.id, a]));
  agents.forEach((a) => a.dependencies.forEach((dep) => byId.get(dep.id)?.dependents.push(a.id)));
  return agents;
}

export const AGENTS: readonly AgentDefinition[] = Object.freeze(build());

export const AGENT_BY_ID: ReadonlyMap<string, AgentDefinition> = new Map(AGENTS.map((a) => [a.id, a]));
export const AGENT_BY_SLUG: ReadonlyMap<string, AgentDefinition> = new Map(AGENTS.map((a) => [a.slug, a]));

export const DOMAIN_SUMMARY = DOMAINS.map((d) => ({ code: d.code, name: d.name, color: d.color, count: d.rows.length }));

export interface GraphEdge {
  from: string;
  to: string;
  type: EdgeType;
}

/** Aristas dirigidas dependencia → dependiente. */
export const EDGES: readonly GraphEdge[] = Object.freeze(
  AGENTS.flatMap((a) => a.dependencies.map((d) => ({ from: d.id, to: a.id, type: d.type }))),
);

/** Orden topológico (Kahn). Lanza si hay ciclo. */
export function topologicalOrder(agents: readonly AgentDefinition[] = AGENTS): string[] {
  const indeg = new Map(agents.map((a) => [a.id, a.dependencies.length]));
  const queue = agents.filter((a) => a.dependencies.length === 0).map((a) => a.id);
  const order: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift() as string;
    order.push(id);
    AGENT_BY_ID.get(id)?.dependents.forEach((dep) => {
      const left = (indeg.get(dep) ?? 0) - 1;
      indeg.set(dep, left);
      if (left === 0) queue.push(dep);
    });
  }
  if (order.length !== agents.length) throw new Error("El grafo de agentes tiene un ciclo");
  return order;
}
