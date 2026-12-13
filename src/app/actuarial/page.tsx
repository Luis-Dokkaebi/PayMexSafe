import type { Metadata } from "next";
import { BacktestLab } from "@/components/lab/BacktestLab";
import { CargoLab } from "@/components/lab/CargoLab";
import { CoherenceLab } from "@/components/lab/CoherenceLab";
import { DemoBanner } from "@/components/ui";

export const metadata: Metadata = { title: "Pay Mex Actuarial Lab" };

const NAV = [
  ["#coherencia", "Coherencia (haces)"],
  ["#fx", "Riesgo FX"],
  ["#carga", "Carga: frecuencia/severidad"],
  ["#capital", "Capital & Reserve Lab"],
  ["#backtesting", "Backtesting"],
];

export default function ActuarialPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Pay Mex Actuarial</p>
      <h1 className="mt-1 text-3xl font-semibold">Laboratorio actuarial y cuantitativo</h1>
      <p className="mt-2 max-w-3xl text-slate-600">
        Dos motores separados: riesgo cambiario (variaciones de tipo de cambio) y siniestros de mercancía (frecuencia × severidad). No se combinan en
        una sola «siniestralidad». No se asume independencia ni normalidad. Cada cifra distingue dato histórico, supuesto, estimación y dato sintético.
      </p>
      <div className="mt-4"><DemoBanner /></div>
      <nav aria-label="Secciones del laboratorio" className="mt-6 flex flex-wrap gap-2 text-sm">
        {NAV.map(([href, label]) => <a key={href} href={href} className="rounded-full border border-slate-300 px-3 py-1 hover:bg-slate-50">{label}</a>)}
      </nav>

      <section id="coherencia" className="mt-10 scroll-mt-20">
        <h2 className="text-2xl font-semibold">Coherencia estructural (teoría de haces)</h2>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Inspirado en Grothendieck: las cotizaciones por corredor son secciones locales; una visión global solo existe si pegan. Matemática publicada
          (cohomología de gráficas / descomposición de Hodge combinatoria y pegado de covarianzas). No es un método secreto ni promete rendimientos.
        </p>
        <div className="mt-6"><CoherenceLab /></div>
      </section>

      <section id="fx" className="mt-14 scroll-mt-20">
        <h2 className="text-2xl font-semibold">Riesgo FX</h2>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Monte Carlo con t de Student multivariada, VaR y Expected Shortfall al 95 % y 99 %, comparación de coberturas y escenarios de estrés. Úsalo en{" "}
          <a className="text-emerald-700 underline" href="/safe/tipo-de-cambio">Proteger mi tipo de cambio</a>.
        </p>
      </section>

      <section id="carga" className="mt-14 scroll-mt-20">
        <h2 className="text-2xl font-semibold">Seguro de carga: frecuencia × severidad</h2>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Poisson × lognormal con deducible. Sin datos válidos de siniestros (exposición, periodo y definición de siniestro claros), los parámetros son
          supuestos y el resultado no sirve para tarificar.
        </p>
        <div className="mt-6"><CargoLab /></div>
      </section>

      <section id="backtesting" className="mt-14 scroll-mt-20">
        <h2 className="text-2xl font-semibold">Backtesting y riesgo de modelo</h2>
        <div className="mt-6"><BacktestLab /></div>
      </section>
    </div>
  );
}
