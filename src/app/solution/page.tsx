import type { Metadata } from "next";
import Link from "next/link";
import { SolutionForm } from "@/components/SolutionForm";
import { Badge } from "@/components/ui";
import { SERVICES } from "@/lib/solution";

export const metadata: Metadata = { title: "Pay Mex Solution" };

const EVOLUTION = [
  "Detectar errores recurrentes con métricas",
  "Proponer una mejora versionada",
  "Probar offline contra casos dorados",
  "Comparar contra la versión anterior",
  "Revisión humana obligatoria",
  "Aprobar y versionar (política + prompt)",
  "Despliegue gradual (canario)",
  "Monitorear y revertir si empeora",
];

export default function SolutionPage() {
  return (
    <>
      <section className="grid-glow bg-night-950 text-slate-100">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <Badge tone="violet">Consultoría</Badge>
          <h1 className="mt-4 text-4xl font-semibold md:text-5xl">Pay Mex Solution</h1>
          <p className="mt-4 max-w-3xl text-lg text-slate-300">
            Desarrollo de software dinámico con agentes especializados, semánticos y recursivos —que se llaman entre sí a través de un grafo— y que
            evolucionan bajo control humano: cada mejora se prueba, se revisa, se versiona y se puede revertir.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#diagnostico" className="rounded-lg bg-emerald-500 px-5 py-3 font-medium text-night-950">Solicitar diagnóstico</a>
            <Link href="/sala" className="rounded-lg border border-white/20 px-5 py-3">Ver un ejemplo: 137 agentes</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="text-2xl font-semibold">Qué significa «autoevolutivo» aquí</h2>
        <p className="mt-2 max-w-3xl text-slate-600">
          No es un sistema que se reescribe solo. Es un ciclo de aprendizaje controlado. Un agente nunca cambia sus permisos, límites de riesgo,
          políticas de compliance ni código de producción.
        </p>
        <ol className="mt-6 grid gap-3 md:grid-cols-4">
          {EVOLUTION.map((s, i) => (
            <li key={s} className="rounded-xl border border-slate-200 p-4 text-sm"><span className="font-mono text-xs text-violet-600">{String(i + 1).padStart(2, "0")}</span><p className="mt-1">{s}</p></li>
          ))}
        </ol>
      </section>

      <section className="bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <h2 className="text-2xl font-semibold">Servicios: qué es gratis y qué tiene costo</h2>
          <p className="mt-2 max-w-3xl text-slate-600">
            Los niveles gratuitos tienen límites claros. Las tarifas de pago se cotizan por alcance y entregables; no publicamos precios inventados. Los
            tiempos son rangos estimados, no promesas. No ofrecemos «IA ilimitada».
          </p>
          <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-4 py-2 text-left">Servicio</th><th className="text-left">Gratuito (con límites)</th><th className="text-left">De pago (cotización)</th><th className="px-4 text-left">Tiempo estimado</th></tr></thead>
              <tbody>
                {SERVICES.map((s) => (
                  <tr key={s.id} className="border-t border-slate-100">
                    <td className="px-4 py-2 font-medium">{s.name}</td>
                    <td className="text-slate-600">{s.free}</td>
                    <td className="text-slate-600">{s.paid}</td>
                    <td className="px-4 text-slate-600">{s.weeks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">Ejemplos mostrados en este sitio son demos con datos ficticios, no casos de clientes.</p>
        </div>
      </section>

      <section id="diagnostico" className="mx-auto max-w-4xl scroll-mt-20 px-4 py-14">
        <h2 className="text-2xl font-semibold">Solicitar diagnóstico</h2>
        <p className="mt-2 text-sm text-slate-600">Privacidad: pedimos solo lo necesario para contactarte. Si el backend no está conectado, te lo decimos y no se guarda nada.</p>
        <div className="mt-6"><SolutionForm /></div>
      </section>
    </>
  );
}
