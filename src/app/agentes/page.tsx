import type { Metadata } from "next";
import { AgentCatalog } from "@/components/AgentCatalog";
import { DOMAIN_SUMMARY, EDGES } from "@/lib/agents/catalog";

export const metadata: Metadata = { title: "Catálogo de 137 agentes" };

export default function AgentesPage() {
  const total = DOMAIN_SUMMARY.reduce((s, d) => s + d.count, 0);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-semibold">Catálogo de agentes AG-001…AG-{String(total).padStart(3, "0")}</h1>
      <p className="mt-2 max-w-3xl text-slate-600">
        {total} agentes de software en 14 dominios y {EDGES.length} dependencias tipadas. Son agentes de software, no personas. «Autoevolutivo» significa
        aprendizaje controlado: detectar errores, proponer mejora, probar offline, comparar, revisión humana, versionar, desplegar gradualmente y
        revertir si empeora. Ningún agente cambia sus permisos, límites, políticas ni código de producción.
      </p>
      <p className="mt-2 text-sm text-slate-500">
        Suma por dominio: {DOMAIN_SUMMARY.map((d) => `${d.code} ${d.count}`).join(" + ")} = {total}. La distribución sugerida original sumaba 130; se agregó
        el dominio N (7) para la capa de coherencia estructural.
      </p>
      <div className="mt-8"><AgentCatalog /></div>
    </div>
  );
}
