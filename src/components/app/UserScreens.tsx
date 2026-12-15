"use client";

import Link from "next/link";
import { useState } from "react";
import { mxn, pct } from "@/lib/format";
import { unitMargin, WALLET_EXAMPLE } from "@/lib/commerce/margin";
import { parseCatalogCsv, type CatalogRow } from "@/lib/commerce/csv";
import { DEMO_POSTS, DEMO_PROFILES, explainMatch, POST_LABEL } from "@/lib/commerce/feed";

const Tag = ({ children }: { children: React.ReactNode }) => (
  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">{children}</span>
);

export function CredentialCard() {
  const [open, setOpen] = useState(false);
  const m = unitMargin(WALLET_EXAMPLE);
  return (
    <div className="rounded-2xl bg-gradient-to-br from-orange-100 to-rose-100 p-4">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="w-full text-left">
        <p className="text-base font-semibold">¿Perdiste otra vez tu credencial? 🪪</p>
        <p className="text-xs text-slate-600">Toca para ver una experiencia de ejemplo</p>
      </button>
      {open && (
        <div className="mt-3 space-y-2 text-sm">
          <Tag>EJEMPLO DEMO · historial ficticio</Tag>
          <p>
            En tu historial de ejemplo aparecen 3 reportes de extravío en 5 meses. Ponte más buzo, mano: una cartera resistente puede ayudarte a cuidar tus
            documentos. Encontramos opciones de compra y podemos ayudarte a evaluar si existe oportunidad de vender carteras.
          </p>
          <p className="text-xs text-slate-600">Pay Mex no conoce tu historial real: solo usa lo que tú registras y con tu consentimiento.</p>
          <div className="rounded-xl bg-white p-3 text-xs">
            <p className="font-semibold">Simulación de margen (hipotética)</p>
            <ul className="mt-1 space-y-0.5">
              <li>Costo unitario supuesto: {mxn(WALLET_EXAMPLE.unitCostMxn)} + flete {mxn(WALLET_EXAMPLE.freightPerUnitMxn)}</li>
              <li>Aranceles y DTA supuestos: {mxn(m.duties, 2)} → costo puesto {mxn(m.landedCost, 2)}</li>
              <li>Comisión de marketplace: {mxn(m.commission)} · marketing: {mxn(WALLET_EXAMPLE.marketingPerUnitMxn)}</li>
              <li>Precio de venta supuesto: {mxn(WALLET_EXAMPLE.salePriceMxn)}</li>
              <li className="font-semibold">Margen estimado: {mxn(m.margin, 2)} ({pct(m.marginPct)})</li>
              <li className="text-slate-500">IVA de importación {mxn(m.ivaCashFlow, 2)}: flujo acreditable si estás inscrito. No son precios reales.</li>
            </ul>
          </div>
          <p>Podemos ayudarte a investigar proveedores, calcular el costo puesto en México y probar si hay mercado para vender este producto.</p>
        </div>
      )}
    </div>
  );
}

export function SafeShortcut() {
  return (
    <div className="rounded-2xl bg-night-950 p-4 text-white">
      <p className="text-sm font-semibold">Pay Mex Safe</p>
      <p className="text-xs text-slate-300">¿Compras en dólares o yuanes? Mira cuánto te puede mover el tipo de cambio.</p>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <Link href="/safe/tipo-de-cambio" className="rounded-lg bg-emerald-500 p-2 text-center font-medium text-night-950">Mi tipo de cambio</Link>
        <Link href="/safe/mercancia" className="rounded-lg bg-white/10 p-2 text-center">Mi mercancía</Link>
      </div>
    </div>
  );
}

export function Feed() {
  return (
    <ul className="space-y-2">
      {DEMO_POSTS.map((p) => (
        <li key={p.id} className="rounded-xl border border-slate-200 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold">{p.author}</span>
            <span className="text-[10px] text-slate-400">hace {p.minutesAgo} min</span>
          </div>
          <span className="mt-1 inline-block rounded bg-cyan-50 px-1.5 text-[10px] text-cyan-800">{POST_LABEL[p.kind]}</span>
          <p className="mt-1">{p.body}</p>
          <div className="mt-2 flex gap-3 text-[11px] text-slate-500">
            <button type="button">Me interesa</button>
            <button type="button">Guardar</button>
            <button type="button">Reportar</button>
          </div>
        </li>
      ))}
      <li className="text-center text-[11px] text-slate-400">Publicaciones demo · orden cronológico</li>
    </ul>
  );
}

export function Discover() {
  const [i, setI] = useState(0);
  const [liked, setLiked] = useState<string[]>([]);
  const p = DEMO_PROFILES[i % DEMO_PROFILES.length];
  const next = (like: boolean) => {
    if (like) setLiked((l) => [...l, p.name]);
    setI((x) => x + 1);
  };
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between"><Tag>PERFIL DEMO</Tag><span className="text-[10px] text-slate-500">{p.role.replace("_", " ")}</span></div>
        <p className="mt-2 text-base font-semibold">{p.name}</p>
        <p className="text-xs text-slate-500">{p.city}</p>
        <p className="mt-2 text-xs font-semibold">¿Por qué te lo mostramos?</p>
        <ul className="mt-1 list-disc pl-4 text-xs text-slate-600">{explainMatch(p, "carteras", 1000).map((e) => <li key={e}>{e}</li>)}</ul>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => next(false)} className="rounded-full border border-slate-300 py-2 text-sm">Pasar</button>
        <button type="button" onClick={() => next(true)} className="rounded-full bg-emerald-600 py-2 text-sm text-white">Me interesa</button>
      </div>
      {liked.length > 0 && <p className="text-xs text-slate-500">Te interesaron: {liked.join(", ")}. El contacto se solicita con controles anti-spam.</p>}
    </div>
  );
}

export function ShopPanel() {
  const [rows, setRows] = useState<CatalogRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  return (
    <div className="space-y-3 text-sm">
      <div className="rounded-xl border border-slate-200 p-3">
        <p className="font-semibold">Shopify</p>
        <p className="text-xs text-rose-700">No conectada. La conexión solo se hace con OAuth oficial de Shopify; nunca te pediremos tu contraseña.</p>
        <button type="button" disabled className="mt-2 w-full rounded-lg bg-slate-200 py-2 text-xs text-slate-500">Conectar con Shopify (OAuth pendiente de configurar)</button>
      </div>
      <div className="rounded-xl border border-slate-200 p-3">
        <p className="font-semibold">Importar catálogo CSV</p>
        <p className="text-xs text-slate-500">Columnas: title, price, cost, stock. Se procesa en tu navegador.</p>
        <input
          type="file"
          accept=".csv,text/csv"
          className="mt-2 text-xs"
          aria-label="Archivo CSV de catálogo"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file || file.size > 1_000_000) {
              setErrors(["Archivo ausente o mayor a 1 MB"]);
              return;
            }
            const r = parseCatalogCsv(await file.text());
            setRows(r.rows);
            setErrors(r.errors);
          }}
        />
        {errors.length > 0 && <p className="mt-1 text-xs text-rose-700">{errors.slice(0, 3).join(" · ")}</p>}
        {rows.length > 0 && (
          <ul className="mt-2 space-y-1 text-xs">
            {rows.slice(0, 6).map((r) => <li key={r.title} className="flex justify-between"><span>{r.title}</span><span>margen bruto {pct((r.price - r.cost) / (r.price || 1))}</span></li>)}
          </ul>
        )}
      </div>
    </div>
  );
}
