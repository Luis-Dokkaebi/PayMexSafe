import type { AgentStatus } from "@/lib/sim/engine";
import type { EdgeType } from "@/lib/agents/catalog";

export const STATUS_COLOR: Record<AgentStatus, string> = {
  pendiente: "#1e293b",
  en_cola: "#475569",
  ejecutando: "#22d3ee",
  validando: "#3b82f6",
  completado: "#10b981",
  advertencia: "#fbbf24",
  error: "#f43f5e",
  bloqueado_aprobacion: "#a855f7",
};

export const EDGE_COLOR: Record<EdgeType, string> = {
  datos: "#38bdf8",
  control: "#94a3b8",
  dependencia: "#64748b",
  evidencia: "#a3e635",
  validacion: "#fbbf24",
  aprobacion: "#c084fc",
};

export const EDGE_LABEL: Record<EdgeType, string> = {
  datos: "Datos",
  control: "Control",
  dependencia: "Dependencia",
  evidencia: "Evidencia",
  validacion: "Validación",
  aprobacion: "Aprobación",
};
