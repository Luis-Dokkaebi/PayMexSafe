import type { ReactNode } from "react";

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "amber" | "emerald" | "cyan" | "rose" | "violet" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    emerald: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    cyan: "bg-cyan-50 text-cyan-800 ring-cyan-200",
    rose: "bg-rose-50 text-rose-800 ring-rose-200",
    violet: "bg-violet-50 text-violet-800 ring-violet-200",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${tones[tone]}`}>{children}</span>;
}

export function DemoBanner({ children }: { children?: ReactNode }) {
  return (
    <div role="note" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <strong>DEMO · SIMULACIÓN.</strong>{" "}
      {children ?? "Datos ficticios y sintéticos. No son cotizaciones, pólizas ni recomendaciones de inversión."}
    </div>
  );
}

export function Section({ id, eyebrow, title, intro, children }: { id?: string; eyebrow?: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-7xl px-4 py-14">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">{eyebrow}</p>}
      <h2 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">{title}</h2>
      {intro && <div className="mt-3 max-w-3xl text-slate-600">{intro}</div>}
      <div className="mt-8">{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums shadow-sm focus:border-cyan-500 focus:outline-none";
