"use client";

import { useState } from "react";
import { Badge, DemoBanner, Field, inputCls } from "@/components/ui";
import { mxn } from "@/lib/format";
import { assessCargo, CARGO_DOCUMENTS, CargoSchema, INCOTERMS, type CargoAssessment, type CargoRequest } from "@/lib/safe/cargo";

const DEFAULTS: CargoRequest = {
  goods: "Carteras y mochilas (demo)",
  valueMxn: 1_580_000,
  origin: "Shenzhen (Yantian), China",
  destination: "Guadalajara, Jalisco",
  transport: "maritimo",
  incoterm: "FOB",
  documents: [],
};

export function CargoRequestForm() {
  const [req, setReq] = useState<CargoRequest>(DEFAULTS);
  const [result, setResult] = useState<CargoAssessment | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const set = <K extends keyof CargoRequest>(k: K, v: CargoRequest[K]) => setReq((r) => ({ ...r, [k]: v }));

  return (
    <div className="space-y-6">
      <DemoBanner>Sin aseguradora integrada. No se emite póliza, no se cobra prima y la mercancía no queda asegurada por llenar este formulario.</DemoBanner>
      <form
        className="grid gap-4 rounded-2xl border border-slate-200 p-5 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = CargoSchema.safeParse(req);
          if (!parsed.success) {
            setErrors(parsed.error.issues.map((i) => i.message));
            setResult(null);
            return;
          }
          setErrors([]);
          setResult(assessCargo(parsed.data));
        }}
      >
        <Field label="Mercancía"><input className={inputCls} value={req.goods} onChange={(e) => set("goods", e.target.value)} /></Field>
        <Field label="Valor de la mercancía (MXN)"><input className={inputCls} type="number" min={1} value={req.valueMxn} onChange={(e) => set("valueMxn", Number(e.target.value))} /></Field>
        <Field label="Origen"><input className={inputCls} value={req.origin} onChange={(e) => set("origin", e.target.value)} /></Field>
        <Field label="Destino"><input className={inputCls} value={req.destination} onChange={(e) => set("destination", e.target.value)} /></Field>
        <Field label="Transporte">
          <select className={inputCls} value={req.transport} onChange={(e) => set("transport", e.target.value as CargoRequest["transport"])}>
            <option value="maritimo">Marítimo</option><option value="aereo">Aéreo</option><option value="terrestre">Terrestre</option><option value="multimodal">Multimodal</option>
          </select>
        </Field>
        <Field label="Incoterm (2020)">
          <select className={inputCls} value={req.incoterm} onChange={(e) => set("incoterm", e.target.value as CargoRequest["incoterm"])}>
            {Object.keys(INCOTERMS).map((k) => <option key={k}>{k}</option>)}
          </select>
        </Field>
        <fieldset className="md:col-span-2">
          <legend className="text-sm font-medium text-slate-700">Documentos que ya tienes</legend>
          <div className="mt-2 flex flex-wrap gap-3">
            {CARGO_DOCUMENTS.map((d) => (
              <label key={d} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={req.documents.includes(d)} onChange={(e) => set("documents", e.target.checked ? [...req.documents, d] : req.documents.filter((x) => x !== d))} />
                {d}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="md:col-span-2"><button type="submit" className="rounded-lg bg-emerald-600 px-5 py-2.5 font-medium text-white">Preparar solicitud</button></div>
        {errors.length > 0 && <ul role="alert" className="list-disc pl-5 text-sm text-rose-700 md:col-span-2">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      </form>

      {result && (
        <section aria-live="polite" className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-2"><h2 className="text-lg font-semibold">Tu solicitud</h2><Badge tone={result.status === "borrador" ? "amber" : "cyan"}>{result.status === "borrador" ? "Borrador" : "Lista para enviar"}</Badge></div>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="text-slate-500">Suma asegurada solicitada</dt><dd>{mxn(req.valueMxn)} (la aseguradora puede ajustar, p. ej. valor CIF + 10 %)</dd></div>
              <div><dt className="text-slate-500">Cuándo pasa el riesgo a ti</dt><dd>{result.buyerBearsTransitRisk}</dd></div>
              <div><dt className="text-slate-500">Orientación</dt><dd>{result.advice}</dd></div>
              {result.missingDocuments.length > 0 && <div><dt className="text-slate-500">Falta</dt><dd>{result.missingDocuments.join(", ")}</dd></div>}
            </dl>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5 text-sm">
            <h2 className="text-lg font-semibold">Lo que define la aseguradora</h2>
            <table className="mt-3 w-full">
              <tbody>
                {["Prima", "Deducible", "Coberturas", "Exclusiones", "Vigencia", "Aseguradora"].map((k) => (
                  <tr key={k} className="border-t border-slate-100"><th className="py-2 text-left font-normal text-slate-500">{k}</th><td className="text-right">Pendiente: sin cotización recibida</td></tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-slate-500">
              Referencia general: las pólizas de carga suelen basarse en cláusulas tipo «A» (todo riesgo con exclusiones) o «B/C» (riesgos nombrados).
              Exclusiones típicas: embalaje insuficiente, vicio propio, demora y, salvo extensión, guerra y huelgas. La póliza real manda.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
