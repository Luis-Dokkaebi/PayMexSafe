import { AGENTS } from "@/lib/agents/catalog";
import { counters, STATUS_LABEL, type SimState } from "@/lib/sim/engine";
import { DEMO_LABEL } from "@/lib/sim/demo-case";
import { clock } from "@/lib/format";

export function reportMarkdown(state: SimState): string {
  const c = counters(state);
  const lines = [
    `# Reporte de ejecución ${state.runId}`,
    "",
    `- Modo: ${state.mode} (${DEMO_LABEL})`,
    `- Semilla: ${state.seed}`,
    `- Tiempo simulado: ${clock(state.t)}`,
    `- Agentes: ${c.registered} registrados, ${c.completed} completados, ${c.warnings} con advertencia, ${c.errors} con error, ${c.blocked} bloqueados`,
    `- Evidencias: ${c.evidence}`,
    `- Checkpoints: ${state.checkpoints}`,
    "",
    "## Aprobaciones humanas",
    ...state.approvals.map((a) => `- ${a.agentId}: ${a.status} por ${a.reviewer ?? "pendiente"} (${clock(a.requestedAt)} → ${a.decidedAt !== null ? clock(a.decidedAt) : "—"})`),
    "",
    "## Salidas por agente",
    "| ID | Agente | Estado | Evidencia | Salida |",
    "|---|---|---|---|---|",
    ...AGENTS.map((a) => {
      const r = state.agents[a.id];
      return `| ${a.id} | ${a.name} | ${STATUS_LABEL[r.status]} | ${r.evidenceHash ?? "—"} | ${(r.output?.summary ?? "").replace(/\|/g, "/")} |`;
    }),
    "",
    "## Bitácora",
    ...state.events.map((e) => `- ${clock(e.t)} [${e.type}] ${e.agentId ?? "sistema"} — ${e.message}`),
    "",
    "Este reporte es una simulación demo reproducible. No es validación actuarial real, cotización ni póliza.",
  ];
  return lines.join("\n");
}

export function download(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
