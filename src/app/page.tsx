import Link from "next/link";
import { GraphPreview } from "@/components/GraphPreview";
import { Badge, Section } from "@/components/ui";
import { DOMAIN_SUMMARY } from "@/lib/agents/catalog";
import { OrquestacionN4 } from "@/components/OrquestacionN4";
import { DualidadN4 } from "@/components/DualidadN4";
import { VentureN4 } from "@/components/VentureN4";

const PILLARS = [
  {
    href: "/safe/tipo-de-cambio",
    title: "Proteger mi tipo de cambio",
    body: "Calcula tu exposición en USD, CNY o HKD, simula escenarios con colas pesadas y compara sin cobertura, forward parcial, forward total y opción indicativa.",
    tag: "Cobertura cambiaria",
  },
  {
    href: "/safe/mercancia",
    title: "Proteger mi mercancía",
    body: "Prepara tu solicitud de seguro de carga con ruta, Incoterm y documentos. La póliza solo la emite una aseguradora autorizada.",
    tag: "Seguro de carga",
  },
  {
    href: "/actuarial",
    title: "Pay Mex Actuarial",
    body: "Monte Carlo, VaR, Expected Shortfall, frecuencia/severidad y capital económico indicativo, con supuestos y semilla visibles.",
    tag: "Laboratorio",
  },
  {
    href: "/solution",
    title: "Pay Mex Solution",
    body: "Consultoría en software dinámico y agentes especializados autoevolutivos con control humano, versionado y rollback.",
    tag: "Consultoría",
  },
];

export default function Home() {
  return (
    <>
      <VentureN4 venture="11" />
      <OrquestacionN4 sitio="Pay Mex Safe" modulo="Seguro de tipo de cambio y mercancía" />
      <DualidadN4 sitio="Pay Mex Safe" modulo="Seguro de tipo de cambio y mercancía" />
      <section className="grid-glow relative overflow-hidden bg-night-950 text-slate-100">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="cyan">137 agentes AG-001…AG-137</Badge>
              <Badge tone="amber">Versión demo</Badge>
            </div>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight md:text-6xl">
              Pay Mex <span className="bg-gradient-to-r from-cyan-300 to-emerald-400 bg-clip-text text-transparent">Safe</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-300">
              Pay Mex Safe te ayuda a analizar y reducir el impacto que los movimientos del tipo de cambio pueden tener en el costo de
              tus compras internacionales. México ↔ Estados Unidos y México ↔ China.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/safe/tipo-de-cambio" className="rounded-lg bg-emerald-500 px-5 py-3 font-medium text-night-950 hover:bg-emerald-400">
                Proteger mi tipo de cambio
              </Link>
              <Link href="/safe/mercancia" className="rounded-lg border border-white/20 px-5 py-3 font-medium hover:bg-white/10">
                Proteger mi mercancía
              </Link>
              <Link href="/sala" className="rounded-lg px-5 py-3 font-medium text-cyan-300 hover:text-cyan-200">
                Ver la sala de agentes →
              </Link>
            </div>
            <p className="mt-6 max-w-xl text-xs text-slate-400">
              Pay Mex es proveedor tecnológico. No emite pólizas, no ejecuta derivados y no recibe dinero de importadores. Cifras de demo
              etiquetadas.
            </p>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[560px]">
            <GraphPreview />
          </div>
        </div>
      </section>

      <Section eyebrow="Qué hace" title="Cuatro líneas, cada una con su límite claro">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <Link key={p.href} href={p.href} className="group rounded-2xl border border-slate-200 p-5 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg">
              <Badge tone="emerald">{p.tag}</Badge>
              <h3 className="mt-3 text-lg font-semibold group-hover:text-emerald-700">{p.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{p.body}</p>
            </Link>
          ))}
        </div>
      </Section>

      <section className="bg-slate-50">
        <Section
          eyebrow="Matemática estructural"
          title="Coherencia de tipos de cambio con teoría de haces (inspiración Grothendieck)"
          intro={
            <>
              <p>
                Cada corredor (México–EE.UU., México–China, México–Hong Kong) ve solo una parte del mercado: es una <em>sección local</em>.
                Pay Mex Safe verifica si esas piezas <em>pegan</em> en una visión global coherente y mide la obstrucción cuando no lo hacen.
              </p>
              <p className="mt-3 text-sm text-slate-500">
                Honestidad: los métodos de fondos como Medallion son privados y no se replican aquí. Lo que sí hacemos es usar matemática
                publicada y verificable —cohomología de gráficas (descomposición de Hodge combinatoria) y la condición de pegado de haces—
                para detectar cotizaciones inconsistentes y construir covarianzas coherentes. No garantiza ganancias ni elimina pérdidas.
              </p>
            </>
          }
        >
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["H¹ de la gráfica de monedas", "Los log-tipos son una 1-cocadena ω. Si ω = δ⁰φ, las cotizaciones son coherentes; si no, la holonomía en cada ciclo (en puntos base) señala datos desfasados o arbitraje aparente."],
              ["Sección global", "Resolvemos φ por mínimos cuadrados ponderados (laplaciano) y derivamos tipos coherentes para pares sin cotización directa, como MXN/CNY."],
              ["Condición de pegado", "Las covarianzas por corredor deben coincidir en sus traslapes. Medimos la discrepancia, pegamos y proyectamos a la matriz semidefinida positiva más cercana."],
            ].map(([t, b]) => (
              <div key={t} className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-slate-600">{b}</p>
              </div>
            ))}
          </div>
          <Link href="/actuarial#coherencia" className="mt-6 inline-block font-medium text-emerald-700 underline">
            Probar la capa de coherencia en el laboratorio
          </Link>
        </Section>
      </section>

      <Section eyebrow="Arquitectura" title="137 agentes con responsabilidad, evidencia y control humano" intro="La distribución sugerida sumaba 130; se añadió el dominio N (coherencia estructural, 7 agentes) para llegar exactamente a 137.">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {DOMAIN_SUMMARY.map((d) => (
            <div key={d.code} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} aria-hidden="true" />
                <span className="font-mono text-xs text-slate-500">{d.code}</span> {d.name}
              </span>
              <span className="font-semibold tabular-nums">{d.count}</span>
            </div>
          ))}
          <div className="flex items-center justify-between rounded-lg bg-night-950 px-3 py-2 text-sm text-white">
            <span>Total</span>
            <span className="font-semibold">{DOMAIN_SUMMARY.reduce((s, d) => s + d.count, 0)}</span>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/sala" className="rounded-lg bg-night-950 px-4 py-2 text-white">Abrir la sala de agentes</Link>
          <Link href="/agentes" className="rounded-lg border border-slate-300 px-4 py-2">Ver catálogo completo</Link>
        </div>
      </Section>
    </>
  );
}
