/**
 * Disposición determinista del grafo: orquestador al centro, un sector angular por
 * dominio y radio creciente por etapa (el trabajo avanza del centro hacia afuera).
 */
import { AGENTS, DOMAIN_SUMMARY } from "./catalog";

export interface NodePosition {
  id: string;
  x: number;
  y: number;
}

export const LAYOUT_RADIUS = 900;

export function computeLayout(): Map<string, NodePosition> {
  const pos = new Map<string, NodePosition>();
  const sectors = DOMAIN_SUMMARY.length;
  const width = (2 * Math.PI) / sectors;
  DOMAIN_SUMMARY.forEach((d, di) => {
    const members = AGENTS.filter((a) => a.domain === d.code && a.slug !== "orchestrator").sort((a, b) => a.stage - b.stage || a.id.localeCompare(b.id));
    const center = -Math.PI / 2 + di * width;
    members.forEach((a, i) => {
      const t = members.length === 1 ? 0 : i / (members.length - 1) - 0.5;
      const angle = center + t * width * 0.86;
      const radius = 230 + (a.stage / 22) * 560 + (i % 3) * 42;
      pos.set(a.id, { id: a.id, x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
    });
  });
  pos.set("AG-001", { id: "AG-001", x: 0, y: 0 });
  return pos;
}

export const LAYOUT: ReadonlyMap<string, NodePosition> = computeLayout();
