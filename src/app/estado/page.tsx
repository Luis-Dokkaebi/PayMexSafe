import type { Metadata } from "next";
import { Badge } from "@/components/ui";
import { AGENTS } from "@/lib/agents/catalog";
import { appEnvironment, supabaseStatus } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Estado: real, demo y pendiente" };
export const dynamic = "force-dynamic";

type Tone = "emerald" | "amber" | "rose" | "cyan";

export default function EstadoPage() {
  const sb = supabaseStatus();
  const rows: [string, string, Tone, string][] = [
    ["Catálogo de agentes", `${AGENTS.length} agentes AG-001…AG-137`, "emerald", "Real (código y seed SQL)"],
    ["Motor matemático (FX, haces, actuaría, backtesting)", "Funciones con pruebas unitarias", "emerald", "Real, con datos sintéticos"],
    ["Orquestación LangGraph", "137 nodos, checkpoints, interrupt() humano", "emerald", "Real en worker (npm run graph:run); sin LLM"],
    ["Sala de agentes en el navegador", "Simulación reproducible por semilla", "amber", "SIMULACIÓN"],
    ["Supabase", sb.configured ? `Configurado (${sb.url})` : "Sin variables de entorno", sb.configured ? "emerald" : "rose", sb.configured ? "Conectado" : "Pendiente"],
    ["Migraciones + RLS", "Probadas en Postgres 16 local (10 grupos)", "cyan", sb.configured ? "Aplicar con supabase db push" : "Pendiente de proyecto Supabase"],
    ["Despliegue en Vercel", "Requiere conectar el repositorio", "rose", "Pendiente de autorización"],
    ["Datos de mercado FX", "Sintéticos", "amber", "Pendiente de proveedor de datos"],
    ["Aseguradora autorizada", "Sin integración", "rose", "Pendiente"],
    ["Contraparte FX autorizada", "Sin integración", "rose", "Pendiente"],
    ["Shopify OAuth", "Sin app registrada", "rose", "Pendiente"],
    ["LLM para agentes tipo llm", "No configurado", "rose", "Pendiente (opcional)"],
    ["Equipo humano verificado", "0 perfiles", "rose", "Pendiente de carga"],
  ];
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-semibold">Qué funciona hoy</h1>
      <p className="mt-2 text-slate-600">Entorno: <strong>{appEnvironment()}</strong>. Esta página se calcula en el servidor en cada visita. Estado JSON: <a className="underline" href="/api/health">/api/health</a>.</p>
      <table className="mt-6 w-full text-sm">
        <thead className="text-xs text-slate-500"><tr><th className="py-2 text-left">Componente</th><th className="text-left">Detalle</th><th className="text-right">Estado</th></tr></thead>
        <tbody>
          {rows.map(([c, d, tone, s]) => (
            <tr key={c} className="border-t border-slate-100"><td className="py-2 font-medium">{c}</td><td className="text-slate-600">{d}</td><td className="text-right"><Badge tone={tone}>{s}</Badge></td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
