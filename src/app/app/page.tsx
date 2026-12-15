import type { Metadata } from "next";
import { UserApp } from "@/components/app/UserApp";

export const metadata: Metadata = { title: "Ver como usuario" };

export default function AppPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-semibold">La app Pay Mex, desde tres perfiles</h1>
      <p className="mt-2 max-w-3xl text-slate-600">Lenguaje sencillo, pantallas claras y nada de cifras inventadas presentadas como reales.</p>
      <div className="mt-8"><UserApp /></div>
    </div>
  );
}
