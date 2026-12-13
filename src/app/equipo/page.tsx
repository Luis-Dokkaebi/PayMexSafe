import type { Metadata } from "next";
import { Badge } from "@/components/ui";

export const metadata: Metadata = { title: "Human Research & Validation Team" };

const AREAS = ["Actuaría", "Probabilidad", "Estadística", "Matemáticas financieras", "Optimización", "Econometría", "Física", "Ciencia de datos", "Ciberseguridad"];

export default function EquipoPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Badge tone="violet">Personas reales · por registrar</Badge>
      <h1 className="mt-3 text-3xl font-semibold">Human Research &amp; Validation Team</h1>
      <p className="mt-3 text-slate-600">
        Pay Mex informa que cuenta con un equipo de 137 matemáticos humanos. Aquí solo se mostrarán perfiles con identidad, credenciales y
        participación verificadas. Hoy no hay ningún perfil cargado, así que no mostramos nombres, títulos ni afiliaciones.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-4">
        {[
          ["137", "Capacidad objetivo declarada"],
          ["0", "Personas registradas y verificadas"],
          ["137", "Agentes de software (no son personas)"],
          ["0", "Revisiones de modelo firmadas"],
        ].map(([v, l]) => (
          <div key={l} className="rounded-xl border border-slate-200 p-4"><p className="text-2xl font-semibold">{v}</p><p className="text-xs text-slate-500">{l}</p></div>
        ))}
      </div>
      <h2 className="mt-10 text-xl font-semibold">Áreas de especialidad previstas</h2>
      <div className="mt-3 flex flex-wrap gap-2">{AREAS.map((a) => <Badge key={a}>{a}</Badge>)}</div>
      <h2 className="mt-10 text-xl font-semibold">Qué se registra por cada persona</h2>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
        <li>Perfil profesional, especialidad y experiencia, con credenciales verificadas por un tercero o documento.</li>
        <li>Modelos de los que es revisora responsable, con aprobaciones, comentarios y hash de evidencia (tabla model_reviews).</li>
        <li>Conflictos de interés declarados.</li>
        <li>Versionado de los modelos revisados.</li>
      </ul>
      <p className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Siempre se distinguen: agentes de software, personas reales del equipo, agentes demo y agentes ejecutados en producción. Un agente artificial
        nunca se presenta como matemático humano.
      </p>
    </div>
  );
}
