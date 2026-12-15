/** Genera docs/AGENTES.md (lista + matriz de dependencias) y docs/evidence/agent-graph.json. */
import { mkdirSync, writeFileSync } from "node:fs";
import { AGENTS, DOMAIN_SUMMARY, EDGES } from "../src/lib/agents/catalog";
import { STAGES } from "../src/lib/agents/stages";

const total = DOMAIN_SUMMARY.reduce((s, d) => s + d.count, 0);
const lines: string[] = [
  "# Catálogo de 137 agentes",
  "",
  "Generado por `scripts/gen-docs.ts` desde `src/lib/agents/catalog-data.ts`. No editar a mano.",
  "",
  "## Distribución por dominio",
  "",
  "| Dominio | Nombre | Agentes |",
  "|---|---|---|",
  ...DOMAIN_SUMMARY.map((d) => `| ${d.code} | ${d.name} | ${d.count} |`),
  `| | **Total** | **${total}** |`,
  "",
  "La distribución sugerida en el requerimiento (A–M) suma 130. Se agregó el dominio **N · Coherencia estructural (teoría de haces)** con 7 agentes para implementar la capa inspirada en Grothendieck y llegar exactamente a 137.",
  "",
  "## Etapas",
  "",
  ...STAGES.map((s) => `${s.n}. ${s.name}${s.newDesign ? " *(diseño nuevo)*" : ""} — ${AGENTS.filter((a) => a.stage === s.n).length} agentes`),
  "",
  "## Lista y matriz de dependencias",
  "",
  "Tipos de arista: datos, control, dependencia, evidencia, validación, aprobación.",
  "",
  "| ID | Agente | Dom. | Tipo | Etapa | Depende de | Alimenta a |",
  "|---|---|---|---|---|---|---|",
  ...AGENTS.map((a) => `| ${a.id} | ${a.name} | ${a.domain} | ${a.kind} | ${a.stage} | ${a.dependencies.map((d) => `${d.id} (${d.type})`).join(", ") || "—"} | ${a.dependents.join(", ") || "—"} |`),
  "",
  `Total de aristas: ${EDGES.length}.`,
];
writeFileSync("docs/AGENTES.md", `${lines.join("\n")}\n`);
mkdirSync("docs/evidence", { recursive: true });
writeFileSync(
  "docs/evidence/agent-graph.json",
  `${JSON.stringify({ nodes: AGENTS.map((a) => ({ id: a.id, slug: a.slug, name: a.name, domain: a.domain, kind: a.kind, stage: a.stage })), edges: EDGES }, null, 1)}\n`,
);
process.stdout.write(`docs/AGENTES.md y agent-graph.json: ${AGENTS.length} nodos, ${EDGES.length} aristas\n`);
