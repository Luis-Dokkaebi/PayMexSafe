import type { Metadata } from "next";
import { CargoRequestForm } from "@/components/safe/CargoRequestForm";

export const metadata: Metadata = { title: "Proteger mi mercancía" };

export default function Page() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Pay Mex Safe · Seguro de carga</p>
      <h1 className="mt-1 text-3xl font-semibold">Proteger mi mercancía</h1>
      <p className="mt-2 max-w-3xl text-slate-600">
        El seguro de transporte cubre riesgos asegurados de la carga durante el tránsito, según póliza, exclusiones y deducibles. Es un producto
        distinto de la cobertura cambiaria. Pay Mex prepara la solicitud; la póliza solo la emite una aseguradora autorizada.
      </p>
      <div className="mt-8"><CargoRequestForm /></div>
    </div>
  );
}
