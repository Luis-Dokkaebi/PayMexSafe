"use client";

import { useState } from "react";
import { SERVICES, SolutionRequestSchema, type ServiceId } from "@/lib/solution";
import { Field, inputCls } from "./ui";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "ok" } | { kind: "error"; message: string };

export function SolutionForm() {
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [services, setServices] = useState<ServiceId[]>(["agentes"]);
  const [description, setDescription] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  return (
    <form
      className="grid gap-4 rounded-2xl border border-slate-200 p-5 md:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const payload = { company, email, services, description, consent, website: website || undefined };
        const parsed = SolutionRequestSchema.safeParse(payload);
        if (!parsed.success) {
          setStatus({ kind: "error", message: parsed.error.issues.map((i) => i.message).join(". ") });
          return;
        }
        setStatus({ kind: "sending" });
        try {
          const res = await fetch("/api/solution", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) });
          const body = (await res.json()) as { success: boolean; error: string | null };
          setStatus(body.success ? { kind: "ok" } : { kind: "error", message: body.error ?? "Error desconocido" });
        } catch {
          setStatus({ kind: "error", message: "Sin conexión con el servidor. Tu solicitud no fue enviada." });
        }
      }}
    >
      <Field label="Empresa o proyecto"><input className={inputCls} value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="organization" /></Field>
      <Field label="Correo de contacto"><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
      <fieldset className="md:col-span-2">
        <legend className="text-sm font-medium text-slate-700">Servicios de interés</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {SERVICES.map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={services.includes(s.id)} onChange={(e) => setServices((x) => (e.target.checked ? [...x, s.id] : x.filter((y) => y !== s.id)))} />
              {s.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="md:col-span-2">
        <Field label="¿Qué necesitas resolver?"><textarea className={`${inputCls} min-h-28`} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
      </div>
      <div aria-hidden="true" className="hidden">
        <label>No llenar<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
      </div>
      <label className="flex items-start gap-2 text-sm md:col-span-2">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
        Acepto que Pay Mex use estos datos solo para responder esta solicitud. Puedo pedir su eliminación en cualquier momento.
      </label>
      <div className="md:col-span-2">
        <button type="submit" disabled={status.kind === "sending"} className="rounded-lg bg-emerald-600 px-5 py-2.5 font-medium text-white disabled:opacity-50">
          {status.kind === "sending" ? "Enviando…" : "Solicitar diagnóstico"}
        </button>
        <div aria-live="polite" className="mt-3 text-sm">
          {status.kind === "ok" && <p className="text-emerald-700">Solicitud guardada. Te contactaremos por correo.</p>}
          {status.kind === "error" && <p className="text-rose-700">{status.message}</p>}
        </div>
      </div>
    </form>
  );
}
