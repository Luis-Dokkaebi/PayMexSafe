import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui";

export const metadata: Metadata = { title: "Pay Mex Safe" };

const PRODUCTS = [
  ["Seguro de transporte de mercancías", "Cubre riesgos asegurados de la carga en tránsito según póliza, exclusiones y deducibles.", "Lo emite una aseguradora autorizada."],
  ["Cobertura cambiaria", "Instrumento financiero que puede reducir la incertidumbre del tipo de cambio. No es seguro de carga ni garantiza que no haya pérdidas.", "Lo ejecuta una contraparte habilitada."],
  ["Servicio Pay Mex", "Software, análisis, documentación y coordinación, con tarifa propia y transparente.", "Lo presta Pay Mex como proveedor tecnológico."],
  ["Prima o precio del derivado", "Lo define la aseguradora o la contraparte. Pay Mex no lo inventa.", "Se muestra solo cuando existe una cotización real."],
];

export default function SafeHub() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <Badge tone="emerald">Línea prioritaria</Badge>
      <h1 className="mt-3 text-3xl font-semibold md:text-4xl">Pay Mex Safe</h1>
      <p className="mt-3 max-w-3xl text-lg text-slate-600">
        Pay Mex Safe te ayuda a analizar y reducir el impacto que los movimientos del tipo de cambio pueden tener en el costo de tus compras
        internacionales.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Link href="/safe/tipo-de-cambio" className="rounded-2xl bg-night-950 p-6 text-white transition hover:-translate-y-0.5">
          <p className="text-sm text-cyan-300">MXN/USD · MXN/CNY · USD/CNY</p>
          <h2 className="mt-2 text-2xl font-semibold">Proteger mi tipo de cambio</h2>
          <p className="mt-2 text-slate-300">Exposición, escenarios con colas pesadas, sin cobertura vs. parcial vs. alternativas indicativas.</p>
        </Link>
        <Link href="/safe/mercancia" className="rounded-2xl border-2 border-emerald-500 p-6 transition hover:-translate-y-0.5">
          <p className="text-sm text-emerald-700">Ruta, Incoterm y documentos</p>
          <h2 className="mt-2 text-2xl font-semibold">Proteger mi mercancía</h2>
          <p className="mt-2 text-slate-600">Prepara tu solicitud de seguro de carga para una aseguradora autorizada.</p>
        </Link>
      </div>
      <h2 className="mt-12 text-xl font-semibold">Cuatro cosas distintas que no se mezclan</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {PRODUCTS.map(([t, b, w]) => (
          <div key={t} className="rounded-xl border border-slate-200 p-4">
            <h3 className="font-semibold">{t}</h3>
            <p className="mt-2 text-sm text-slate-600">{b}</p>
            <p className="mt-2 text-xs font-medium text-slate-500">{w}</p>
          </div>
        ))}
      </div>
      <div className="mt-10 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <strong>Modelo jurídico (MVP).</strong> Pay Mex no es aseguradora, mutualidad, fondo de seguros, banco, casa de cambio, broker ni entidad
        financiera autorizada. Es proveedor tecnológico y coordinador de información. Antes de ofrecer cobertura como producto propio se debe validar
        la estructura con abogados y especialistas en regulación mexicana (seguros, valores y prevención de lavado de dinero).
      </div>
    </div>
  );
}
