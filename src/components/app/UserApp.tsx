"use client";

import Link from "next/link";
import { useState } from "react";
import { PhoneFrame } from "@/components/phone/PhoneFrame";
import { CredentialCard, Discover, Feed, SafeShortcut, ShopPanel } from "./UserScreens";

const PROFILES = [
  { id: "usuario", label: "Usuario Pay Mex", who: "Persona emprendedora mexicana" },
  { id: "influencer", label: "Emprendedor / influencer", who: "Vende y recomienda productos" },
  { id: "tienda", label: "Tienda Shopify", who: "Comercio en línea" },
] as const;

type ProfileId = (typeof PROFILES)[number]["id"];
const TABS: Record<ProfileId, string[]> = {
  usuario: ["Inicio", "Descubrir", "Feed", "Mis trámites"],
  influencer: ["Perfil", "Feed", "Sourcing", "Solution"],
  tienda: ["Tienda", "Riesgo", "Descubrir"],
};

function Docs() {
  const items = [
    ["Identificación oficial", "Solo si cotizas con una contraparte que la exige", "pendiente"],
    ["RFC / constancia fiscal", "Para facturar y validar tu régimen", "pendiente"],
    ["Contacto y consentimiento", "Para responderte", "otorgado (demo)"],
  ];
  return (
    <ul className="space-y-2 text-sm">
      {items.map(([d, why, st]) => (
        <li key={d} className="rounded-xl border border-slate-200 p-3">
          <p className="font-medium">{d}</p>
          <p className="text-xs text-slate-500">Por qué: {why}. Quién lo ve: cumplimiento. Puedes revocar tu consentimiento.</p>
          <p className="mt-1 text-xs">Estado: {st}</p>
        </li>
      ))}
      <li className="text-xs text-slate-500">Nunca pedimos contraseñas, NIP ni tu e.firma por chat.</li>
    </ul>
  );
}

function Screen({ profile, tab }: { profile: ProfileId; tab: string }) {
  if (profile === "usuario") {
    if (tab === "Inicio") return <div className="space-y-3"><CredentialCard /><SafeShortcut /></div>;
    if (tab === "Descubrir") return <Discover />;
    if (tab === "Feed") return <Feed />;
    return <Docs />;
  }
  if (profile === "influencer") {
    if (tab === "Perfil")
      return (
        <div className="space-y-3 text-sm">
          <div className="rounded-xl border border-slate-200 p-3"><p className="font-semibold">@creadora.demo</p><p className="text-xs text-slate-500">Identidad: sin verificar · perfil demo</p></div>
          <div className="rounded-xl border border-slate-200 p-3"><p className="font-semibold">Métricas</p><p className="text-xs text-slate-500">Sin cuentas conectadas: no mostramos seguidores, ventas ni conversiones.</p></div>
          <div className="rounded-xl border border-slate-200 p-3"><p className="font-semibold">Afiliación</p><p className="text-xs text-slate-500">Toda campaña muestra comisión y términos al público.</p></div>
        </div>
      );
    if (tab === "Feed") return <Feed />;
    if (tab === "Sourcing") return <div className="space-y-3"><CredentialCard /><Discover /></div>;
    return (
      <div className="rounded-xl bg-violet-50 p-4 text-sm">
        <p className="font-semibold">Pay Mex Solution</p>
        <p className="mt-1 text-xs">Marketing digital, contenido y automatización con agentes bajo revisión humana.</p>
        <Link href="/solution#diagnostico" className="mt-3 inline-block rounded-lg bg-violet-600 px-3 py-2 text-xs text-white">Pedir diagnóstico</Link>
      </div>
    );
  }
  if (tab === "Tienda") return <ShopPanel />;
  if (tab === "Riesgo") return <div className="space-y-3"><SafeShortcut /><p className="text-xs text-slate-500">Tus órdenes de compra en USD/CNY generan exposición cambiaria. Calcúlala por orden.</p></div>;
  return <Discover />;
}

export function UserApp() {
  const [profile, setProfile] = useState<ProfileId>("usuario");
  const [tab, setTab] = useState("Inicio");
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div>
        <fieldset>
          <legend className="text-sm font-medium">Ver como usuario (datos demo, sin crear cuentas)</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {PROFILES.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={profile === p.id}
                onClick={() => {
                  setProfile(p.id);
                  setTab(TABS[p.id][0]);
                }}
                className={`rounded-xl border p-4 text-left ${profile === p.id ? "border-emerald-500 bg-emerald-50" : "border-slate-200"}`}
              >
                <p className="font-semibold">{p.label}</p>
                <p className="text-xs text-slate-500">{p.who}</p>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="mt-8 space-y-3 text-sm text-slate-600">
          <p>Cada perfil tiene su propio inicio, feed y permisos. Lo que ves aquí está etiquetado como demo.</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Proveedores y perfiles aparecen «sin verificar» hasta pasar un proceso real.</li>
            <li>No hay reseñas ni testimonios inventados.</li>
            <li>Las coincidencias muestran por qué te las recomendamos.</li>
            <li>Shopify solo se conecta por OAuth oficial.</li>
          </ul>
        </div>
      </div>
      <PhoneFrame label={`App Pay Mex como ${profile}`}>
        <div className="bg-night-950 px-4 pb-3 pt-4 text-white">
          <p className="text-xs text-cyan-300">Pay Mex · demo</p>
          <p className="text-lg font-semibold">{PROFILES.find((p) => p.id === profile)?.label}</p>
        </div>
        <div role="tablist" aria-label="Pantallas" className="flex gap-1 overflow-x-auto border-b border-slate-200 px-2">
          {TABS[profile].map((t) => (
            <button key={t} role="tab" type="button" aria-selected={tab === t} onClick={() => setTab(t)} className={`whitespace-nowrap px-3 py-2 text-xs ${tab === t ? "border-b-2 border-emerald-600 font-semibold" : "text-slate-500"}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="p-4" role="tabpanel"><Screen profile={profile} tab={tab} /></div>
      </PhoneFrame>
    </div>
  );
}
