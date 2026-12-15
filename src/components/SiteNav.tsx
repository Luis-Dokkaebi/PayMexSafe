"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/safe", label: "Pay Mex Safe" },
  { href: "/actuarial", label: "Actuarial Lab" },
  { href: "/sala", label: "Sala de 137 agentes" },
  { href: "/app", label: "Ver como usuario" },
  { href: "/solution", label: "Pay Mex Solution" },
  { href: "/equipo", label: "Equipo" },
  { href: "/estado", label: "Estado" },
];

export function SiteNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const dark = path.startsWith("/sala");
  return (
    <header className={`sticky top-0 z-40 border-b backdrop-blur ${dark ? "border-white/10 bg-night-950/85 text-slate-100" : "border-slate-200 bg-white/85"}`}>
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold" aria-label="Pay Mex Safe, inicio">
          <Logo />
          <span>Pay Mex <span className="text-brand-500">Safe</span></span>
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => {
            const active = path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 text-sm transition ${active ? (dark ? "bg-white/10 text-white" : "bg-slate-100 text-slate-900") : dark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          className="rounded-md border border-current/20 px-3 py-1.5 text-sm lg:hidden"
          aria-expanded={open}
          aria-controls="menu-movil"
          onClick={() => setOpen((v) => !v)}
        >
          Menú
        </button>
      </div>
      {open && (
        <nav id="menu-movil" aria-label="Principal móvil" className="border-t border-current/10 px-4 pb-3 lg:hidden">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded px-2 py-2 text-sm">
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
