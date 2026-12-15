"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AGENTS, DOMAIN_SUMMARY } from "@/lib/agents/catalog";
import { inputCls } from "./ui";

export function AgentCatalog() {
  const [q, setQ] = useState("");
  const [domain, setDomain] = useState("todos");
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return AGENTS.filter((a) => (domain === "todos" || a.domain === domain) && (!term || `${a.id} ${a.name} ${a.objective}`.toLowerCase().includes(term)));
  }, [q, domain]);
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <label className="text-sm">
          <span className="sr-only">Buscar agente</span>
          <input className={`${inputCls} w-72`} placeholder="Buscar por ID, nombre u objetivo" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="text-sm">
          <span className="sr-only">Dominio</span>
          <select className={inputCls} value={domain} onChange={(e) => setDomain(e.target.value)}>
            <option value="todos">Todos los dominios</option>
            {DOMAIN_SUMMARY.map((d) => <option key={d.code} value={d.code}>{d.code} · {d.name} ({d.count})</option>)}
          </select>
        </label>
        <p className="self-center text-sm text-slate-500" aria-live="polite">{rows.length} de {AGENTS.length}</p>
      </div>
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr><th className="px-3 py-2 text-left">ID</th><th className="text-left">Agente</th><th className="text-left">Dominio</th><th className="text-left">Tipo</th><th className="text-right">Etapa</th><th className="px-3 text-right">Deps → / ←</th></tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-3 py-2 font-mono text-xs"><Link href={`/agentes/${a.id}`} className="text-emerald-700 underline">{a.id}</Link></td>
                <td><p className="font-medium">{a.name}</p><p className="text-xs text-slate-500">{a.objective}</p></td>
                <td><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: a.color }} aria-hidden="true" />{a.domain}</td>
                <td className="text-xs">{a.kind}</td>
                <td className="text-right tabular-nums">{a.stage}</td>
                <td className="px-3 text-right tabular-nums">{a.dependencies.length} / {a.dependents.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
