import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AGENTS, AGENT_BY_ID } from "@/lib/agents/catalog";
import { STAGES } from "@/lib/agents/stages";
import { Badge } from "@/components/ui";

export function generateStaticParams() {
  return AGENTS.map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const a = AGENT_BY_ID.get(id);
  return { title: a ? `${a.id} · ${a.name}` : "Agente" };
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-slate-100 py-3 md:grid-cols-[220px_1fr]">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

export default async function AgentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = AGENT_BY_ID.get(id);
  if (!a) notFound();
  const link = (x: string) => <Link key={x} href={`/agentes/${x}`} className="mr-2 font-mono text-emerald-700 underline">{x}</Link>;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/agentes" className="text-sm text-slate-500">← Catálogo</Link>
      <p className="mt-4 font-mono text-sm" style={{ color: a.color }}>{a.id} · Dominio {a.domain} — {a.domainName}</p>
      <h1 className="mt-1 text-3xl font-semibold">{a.name}</h1>
      <div className="mt-3 flex flex-wrap gap-2"><Badge tone="cyan">{a.kind}</Badge><Badge>Etapa {a.stage}: {STAGES[a.stage - 1]?.name}</Badge><Badge tone="amber">Agente de software</Badge></div>
      <dl className="mt-6">
        <Row label="Objetivo">{a.objective}</Row>
        <Row label="Descripción de negocio">{a.description}</Row>
        <Row label="Entradas">{a.inputs.map((i) => `${i.name} (${i.format})`).join("; ")}</Row>
        <Row label="Salidas">{a.outputs.map((o) => `${o.name} (${o.format})`).join("; ")}</Row>
        <Row label="Dependencias">{a.dependencies.length ? a.dependencies.map((d) => <span key={d.id} className="mr-3">{link(d.id)}<span className="text-xs text-slate-500">{d.type}</span></span>) : "Nodo raíz"}</Row>
        <Row label="Alimenta a">{a.dependents.length ? a.dependents.map(link) : "Nodo terminal"}</Row>
        <Row label="Herramientas permitidas">{a.tools.join(", ")}</Row>
        <Row label="Modelo / LLM">{a.model}</Row>
        <Row label="Política y límites"><ul className="list-disc pl-4">{a.policy.map((p) => <li key={p}>{p}</li>)}</ul></Row>
        <Row label="Fuente de datos">{a.dataSource}</Row>
        <Row label="Evidencia y trazabilidad">{a.evidence}</Row>
        <Row label="Latencia base (demo)">{a.baseLatencySec} s simulados</Row>
        <Row label="Métrica de calidad">{a.qualityMetric}</Row>
        <Row label="Pruebas de aceptación"><ul className="list-disc pl-4">{a.acceptanceTests.map((t) => <li key={t}>{t}</li>)}</ul></Row>
        <Row label="Responsable humano">{a.humanOwner} (rol; persona por registrar)</Row>
        <Row label="Versión de política / prompt">{a.policyVersion} · {a.promptVersion}</Row>
        <Row label="Historial y rollback">{a.history.map((h) => `${h.version} (${h.date}): ${h.change}; rollback: ${h.rollbackTo ?? "n/a"}`).join(" · ")}</Row>
      </dl>
      <Link href="/sala" className="mt-8 inline-block rounded-lg bg-night-950 px-4 py-2 text-white">Verlo en la sala de agentes</Link>
    </div>
  );
}
