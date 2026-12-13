import type { ReactNode } from "react";

/** Marco de teléfono solo en pantallas grandes; en móvil el contenido se muestra directo (sin teléfono dentro de teléfono). */
export function PhoneFrame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div aria-label={label} className="mx-auto w-full lg:max-w-[340px]">
      <div className="lg:rounded-[2.6rem] lg:border-[10px] lg:border-slate-800 lg:bg-slate-800 lg:shadow-2xl lg:shadow-cyan-500/10">
        <div className="relative overflow-hidden rounded-2xl bg-white text-slate-900 lg:h-[640px] lg:rounded-[2rem]">
          <div className="hidden items-center justify-between px-6 pt-3 text-[11px] font-semibold text-slate-500 lg:flex" aria-hidden="true">
            <span>9:41</span>
            <span className="h-5 w-24 rounded-full bg-slate-900" />
            <span>5G</span>
          </div>
          <div className="scroll-thin h-full overflow-y-auto pb-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
