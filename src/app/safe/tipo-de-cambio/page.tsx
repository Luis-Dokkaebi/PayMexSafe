import type { Metadata } from "next";
import { FxProtect } from "@/components/safe/FxProtect";

export const metadata: Metadata = { title: "Proteger mi tipo de cambio" };

export default function Page() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Pay Mex Safe · Cobertura cambiaria</p>
      <h1 className="mt-1 text-3xl font-semibold">Proteger mi tipo de cambio</h1>
      <p className="mt-2 max-w-3xl text-slate-600">
        Captura tu compra, mide tu exposición y compara qué pasaría sin cobertura, con cobertura parcial o con alternativas indicativas. La cobertura
        cambiaria es un instrumento financiero: no es seguro de carga ni garantiza que no haya pérdidas.
      </p>
      <div className="mt-8">
        <FxProtect />
      </div>
    </div>
  );
}
