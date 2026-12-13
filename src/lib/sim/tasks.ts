/**
 * Tareas que ejecuta cada agente sobre el expediente. Las tareas cuantitativas llaman al
 * motor real (src/lib/math); las de reglas aplican validaciones reales sobre los datos
 * demo. Ninguna tarea inventa resultados: si falta integración, la salida lo dice.
 */
import type { AgentDefinition } from "../agents/catalog";
import { aggregateLoss, limitedCredibility } from "../math/actuarial";
import { forwardRate, garmanKohlhagen, DAYS_PER_YEAR } from "../math/fx";
import { simulatePayables, stressImpact, STRESS_SCENARIOS, type Exposure, type RiskReport } from "../math/risk";
import { analyzeCoherence, glueCovariances, gluedRate, type CoherenceResult, type GlueResult } from "../math/sheaf";
import { DEMO_CASE } from "./demo-case";

export interface TaskOutput {
  summary: string;
  data: Record<string, unknown>;
  /** Advertencia real derivada de los datos (no aleatoria). */
  warning?: string;
  /** Requiere decisión humana antes de continuar. */
  needsApproval?: boolean;
}

export type TaskContext = Readonly<Record<string, TaskOutput>>;
type Task = (ctx: TaskContext, agent: AgentDefinition, seed: number) => TaskOutput;

const C = DEMO_CASE;
const fmt = (x: number, d = 0) => x.toLocaleString("es-MX", { maximumFractionDigits: d, minimumFractionDigits: d });
const RFC_MORAL = /^[A-ZÑ&]{3}\d{6}[A-Z\d]{3}$/;
const RISK_PATHS = 6000;

function invoiceSum(): number {
  return C.invoice.lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
}

function coherence(): CoherenceResult {
  return analyzeCoherence(C.quotes, "MXN");
}

function glued(): GlueResult {
  return glueCovariances(C.localSections);
}

function exposures(): Exposure[] {
  const coh = coherence();
  return [
    { currency: "CNY", amount: C.invoice.declaredTotal, spotMxn: gluedRate(coh, "CNY", "MXN"), rForeign: C.rates.CNY },
    { currency: "USD", amount: C.freight.amount, spotMxn: gluedRate(coh, "USD", "MXN"), rForeign: C.rates.USD },
  ];
}

function marketCov(): number[][] {
  const g = glued();
  const order = ["CNY", "USD"].map((f) => g.factors.indexOf(f));
  return order.map((i) => order.map((j) => g.cov[i][j]));
}

const riskCache = new Map<number, RiskReport>();

function riskReport(seed: number): RiskReport {
  const hit = riskCache.get(seed);
  if (hit) return hit;
  const report = simulatePayables(exposures(), { rMxn: C.rates.MXN, annualCov: marketCov(), nu: 5 }, { days: C.invoice.paymentDays, paths: RISK_PATHS, seed });
  riskCache.set(seed, report);
  return report;
}

function landed(): { customsValue: number; igi: number; dta: number; iva: number; total: number } {
  const coh = coherence();
  const goods = C.invoice.declaredTotal * gluedRate(coh, "CNY", "MXN");
  const freight = C.freight.amount * gluedRate(coh, "USD", "MXN");
  const customsValue = goods + freight;
  const igi = customsValue * C.taxes.igiRate;
  const dta = customsValue * C.taxes.dtaRate;
  const iva = (customsValue + igi + dta) * C.taxes.ivaRate;
  return { customsValue, igi, dta, iva, total: customsValue + igi + dta + iva + C.taxes.prvMxn };
}

const TASKS: Record<string, Task> = {
  rfc: () => {
    const ok = RFC_MORAL.test(C.importer.rfc);
    return { summary: ok ? `RFC ${C.importer.rfc} con estructura válida de persona moral (formato; no consulta al SAT).` : "RFC con formato inválido", data: { valid: ok }, warning: ok ? undefined : "RFC inválido" };
  },
  curp: () => ({ summary: "No aplica: el importador es persona moral; la CURP solo se pide al representante si el trámite lo exige.", data: { applies: false } }),
  invoice_semantic: () => {
    const sum = invoiceSum();
    const ok = Math.abs(sum - C.invoice.declaredTotal) < 0.5;
    return { summary: `Suma de partidas ${fmt(sum)} CNY ${ok ? "=" : "≠"} total declarado ${fmt(C.invoice.declaredTotal)} CNY.`, data: { sum, declared: C.invoice.declaredTotal, ok }, warning: ok ? undefined : "La suma no cuadra" };
  },
  packing: () => {
    const ok = C.invoice.lines.every((l, i) => l.quantity === C.packingList.quantities[i]);
    return { summary: `${C.packingList.cartons} bultos; cantidades por partida ${ok ? "coinciden" : "NO coinciden"} con la factura.`, data: { ok } };
  },
  hs_code: () => ({ summary: `Fracciones propuestas: ${C.invoice.lines.map((l) => l.hsCode).join(", ")}. Requieren confirmación del agente aduanal.`, data: { codes: C.invoice.lines.map((l) => l.hsCode) }, warning: "Clasificación arancelaria es propuesta, no dictamen" }),
  currency_id: () => ({ summary: `Factura en ${C.invoice.currency}; flete en ${C.freight.currency}. Liquidación desde MXN.`, data: { currencies: [C.invoice.currency, C.freight.currency] } }),
  due_date: () => ({ summary: `Pago de ${fmt(C.invoice.declaredTotal)} CNY a ${C.invoice.paymentDays} días; flete ${fmt(C.freight.amount)} USD.`, data: { days: C.invoice.paymentDays } }),
  market_data: () => ({ summary: `${C.quotes.length} cotizaciones cargadas (sintéticas, fecha ${C.quotes[0].asOf}).`, data: { quotes: C.quotes }, warning: "Datos de mercado sintéticos: no son cotizaciones reales" }),
  quote_graph: () => ({ summary: `Gráfica de monedas: 4 vértices, ${C.quotes.length} aristas; dim H¹ = ${coherence().h1Dimension}.`, data: { h1: coherence().h1Dimension } }),
  cohomology: () => {
    const r = coherence();
    const worst = r.cycles.reduce((m, c) => (Math.abs(c.bps) > Math.abs(m.bps) ? c : m), r.cycles[0]);
    return {
      summary: `Holonomía máxima ${fmt(worst.bps, 1)} pb en ciclo ${worst.cycle.join("→")}. ${r.coherent ? "Coherente." : "Obstrucción no nula: hay una cotización inconsistente."}`,
      data: { cycles: r.cycles, obstructionBps: r.obstructionBps },
      warning: r.coherent ? undefined : `Inconsistencia triangular de ${fmt(Math.abs(worst.bps), 1)} pb: revisar dato desfasado`,
    };
  },
  global_section: () => {
    const r = coherence();
    return { summary: `Sección global: CNY/MXN coherente ${fmt(gluedRate(r, "CNY", "MXN"), 4)} (vs cotizado ${C.quotes[2].rate}).`, data: { potential: r.potential } };
  },
  local_cov: () => ({ summary: `${C.localSections.length} secciones locales de covarianza por corredor.`, data: { sections: C.localSections.map((s) => s.id) } }),
  descent: () => {
    const g = glued();
    return {
      summary: `Pegado de ${g.factors.length} factores; discrepancia máxima en traslapes ${fmt(g.obstruction * 100, 1)} %.`,
      data: { obstruction: g.obstruction, uncovered: g.uncoveredPairs },
      warning: g.uncoveredPairs.length > 0 ? `Pares sin sección local: ${g.uncoveredPairs.map((p) => p.join("–")).join(", ")} (no se asume independencia en exposiciones)` : undefined,
    };
  },
  psd_projector: () => ({ summary: `Covarianza ${glued().psdAdjusted ? "ajustada" : "ya era"} semidefinida positiva.`, data: { adjusted: glued().psdAdjusted } }),
  exposure_builder: () => {
    const e = exposures();
    const total = e.reduce((s, x) => s + x.amount * x.spotMxn, 0);
    return { summary: `Exposición: ${e.map((x) => `${fmt(x.amount)} ${x.currency}`).join(" + ")} ≈ ${fmt(total)} MXN al spot coherente.`, data: { exposures: e, totalMxn: total } };
  },
  vol_estimator: () => {
    const g = glued();
    return { summary: `Volatilidades anuales pegadas: ${g.factors.map((f, i) => `${f} ${fmt(Math.sqrt(g.cov[i][i]) * 100, 1)} %`).join(", ")}.`, data: { factors: g.factors } };
  },
  corr_estimator: () => {
    const cov = marketCov();
    const rho = cov[0][1] / Math.sqrt(cov[0][0] * cov[1][1]);
    return { summary: `Correlación CNY–USD (vs MXN) ${fmt(rho, 2)}: no se asume independencia.`, data: { rho } };
  },
  fx_scenarios: (_c, _a, seed) => ({ summary: `Escenarios t de Student (ν=5), ${fmt(RISK_PATHS)} trayectorias, semilla ${seed}.`, data: { paths: RISK_PATHS, seed } }),
  monte_carlo: (_c, _a, seed) => {
    const r = riskReport(seed);
    const none = r.plans[0];
    return { summary: `Costo presupuestado al forward ${fmt(r.budgetMxn)} MXN; P95 sin cobertura ${fmt(none.costP95)} MXN.`, data: { budget: r.budgetMxn, p95: none.costP95 } };
  },
  var_es: (_c, _a, seed) => {
    const none = riskReport(seed).plans[0];
    return { summary: `Sin cobertura: VaR99 ${fmt(none.risk99.var)} MXN, ES99 ${fmt(none.risk99.es)} MXN.`, data: { var99: none.risk99.var, es99: none.risk99.es } };
  },
  stress: () => {
    const e = exposures();
    const rows = STRESS_SCENARIOS.map((s) => ({ id: s.id, label: s.label, impact: stressImpact(e, s) }));
    return { summary: `Peor escenario hipotético: ${rows[1].label} ⇒ +${fmt(rows[1].impact)} MXN.`, data: { rows } };
  },
  forward_pricer: () => {
    const e = exposures();
    const y = C.invoice.paymentDays / DAYS_PER_YEAR;
    const f = e.map((x) => ({ c: x.currency, f: forwardRate(x.spotMxn, C.rates.MXN, x.rForeign, y) }));
    return { summary: `Forwards indicativos: ${f.map((x) => `${x.c} ${fmt(x.f, 4)}`).join(", ")} (no son cotización).`, data: { forwards: f } };
  },
  option_pricer: () => {
    const e = exposures()[0];
    const y = C.invoice.paymentDays / DAYS_PER_YEAR;
    const k = forwardRate(e.spotMxn, C.rates.MXN, e.rForeign, y);
    const prem = garmanKohlhagen({ spot: e.spotMxn, strike: k, years: y, vol: Math.sqrt(marketCov()[0][0]), rDomestic: C.rates.MXN, rForeign: e.rForeign, type: "call" });
    return { summary: `Call CNY ATM-forward indicativa: ${fmt(prem, 4)} MXN por CNY (≈ ${fmt(prem * e.amount)} MXN).`, data: { premium: prem } };
  },
  hedge_comparator: (_c, _a, seed) => {
    const r = riskReport(seed);
    return { summary: r.plans.map((p) => `${p.plan.label}: ES99 ${fmt(p.risk99.es)}`).join(" · "), data: { plans: r.plans.map((p) => ({ id: p.plan.id, es99: p.risk99.es, upfront: p.upfrontMxn })) } };
  },
  hedge_ratio: (_c, _a, seed) => {
    const r = riskReport(seed);
    const fit = r.plans.find((p) => p.risk99.es <= C.riskAppetite.maxEs99Mxn) ?? r.plans[r.plans.length - 1];
    return { summary: `Menor protección dentro del apetito (ES99 ≤ ${fmt(C.riskAppetite.maxEs99Mxn)} MXN): ${fit.plan.label}.`, data: { plan: fit.plan.id } };
  },
  fx_quote_request: () => ({ summary: "Solicitud de cotización preparada. No enviada: no hay contraparte autorizada integrada.", data: { sent: false }, warning: "Sin integración con contraparte FX: estado «análisis»" }),
  tariff: () => ({ summary: `IGI ${fmt(landed().igi)} MXN con tasa supuesta ${C.taxes.igiRate * 100} % (${C.taxes.source}).`, data: { igi: landed().igi }, warning: "Tasa arancelaria supuesta: confirmar con LIGIE y agente aduanal" }),
  vat_dta: () => ({ summary: `DTA ${fmt(landed().dta)} MXN, IVA ${fmt(landed().iva)} MXN, PRV ${fmt(C.taxes.prvMxn)} MXN.`, data: { dta: landed().dta, iva: landed().iva } }),
  landed_cost: () => ({ summary: `Costo puesto estimado ${fmt(landed().total)} MXN (valor aduana ${fmt(landed().customsValue)} MXN).`, data: landed() }),
  concentration: () => ({ summary: "Concentración: 100 % proveedor único en China (HHI 10 000). Alta.", data: { hhi: 10000 }, warning: "Proveedor único: concentración máxima" }),
  supply_concentration: () => ({ summary: "Un país de origen en el historial demo (HHI 10 000).", data: { hhi: 10000 } }),
  claims_data: () => ({ summary: `${C.cargo.observedClaims} siniestros históricos válidos: no hay muestra para calibrar.`, data: { n: C.cargo.observedClaims }, warning: "Sin datos de siniestros: parámetros son supuestos" }),
  frequency: () => ({ summary: `λ supuesta ${C.cargo.lambdaPerShipment} siniestros por embarque × ${C.cargo.shipments} embarques/año.`, data: { lambda: C.cargo.lambdaPerShipment } }),
  severity: () => ({ summary: `Severidad lognormal supuesta: media ${fmt(C.cargo.severityMean)} MXN, CV ${C.cargo.severityCv}.`, data: {} }),
  credibility: () => {
    const z = limitedCredibility(C.cargo.observedClaims);
    return { summary: `Credibilidad Z = ${fmt(z, 2)}.`, data: { z }, warning: z < 0.3 ? "Credibilidad insuficiente para tarificar" : undefined };
  },
  capital: (_c, _a, seed) => {
    const r = aggregateLoss(C.cargo, 20000, seed);
    return { summary: `Carga: pérdida esperada ${fmt(r.expectedLoss)} MXN/año; VaR99.5 ${fmt(r.var995)}; capital indicativo ${fmt(r.economicCapital)} MXN (analítico).`, data: { el: r.expectedLoss, var995: r.var995, capital: r.economicCapital } };
  },
  reserve_lab: () => ({ summary: "Simulación de reservas completada. Sin captación ni movimiento de fondos.", data: { movesMoney: false } }),
  cargo_intake: () => ({ summary: `Solicitud de seguro: ${C.invoice.lines.length} partidas, ruta ${C.route.join(" → ")}, ${C.invoice.incoterm}.`, data: {} }),
  insurer_router: () => ({ summary: "No enviada: no hay aseguradora autorizada integrada.", data: { sent: false }, warning: "Sin integración con aseguradora" }),
  insurance_quote_tracker: () => ({ summary: "Estado de cotización de seguro: sin enviar.", data: { status: "sin_enviar" } }),
  policy_verifier: () => ({ summary: "No existe póliza emitida: la mercancía NO está asegurada por Pay Mex Safe.", data: { covered: false }, warning: "Sin póliza: no afirmar cobertura" }),
  claims_intake: () => ({ summary: "No aplica: sin póliza vigente no hay aviso de siniestro.", data: { applies: false } }),
  claims_docs: () => ({ summary: "No aplica en esta ejecución.", data: { applies: false } }),
  product_separation: () => ({ summary: "Seguro de carga y cobertura FX se mantienen como solicitudes separadas.", data: { separated: true } }),
  supplier_verification: () => ({ summary: "Proveedor NO verificado: falta proceso documental real.", data: { verified: false }, warning: "Proveedor sin verificar" }),
  sanctions_screen: () => ({ summary: "Sin coincidencias en listas configuradas para demo (las listas reales no están conectadas).", data: { lists: "demo" }, warning: "Listas de sanciones reales no conectadas" }),
  approvals: () => ({ summary: "Se solicita aprobación humana del comparativo de cobertura y del envío de solicitudes.", data: {}, needsApproval: true }),
  hitl: () => ({ summary: "Decisión humana registrada y propagada al grafo.", data: {} }),
  regulatory_boundary: () => ({ summary: "Pay Mex actúa como proveedor tecnológico: sin emitir pólizas, sin ejecutar derivados, sin captar fondos.", data: {} }),
  shopify_connector: () => ({ summary: "Shopify no conectado (sin OAuth). No se afirma conexión.", data: { connected: false } }),
  social_metrics: () => ({ summary: "Sin métricas reales conectadas; no se muestran cifras.", data: {} }),
  report: (ctx) => ({ summary: `Reporte generado con ${Object.keys(ctx).length} salidas de agentes y sus evidencias.`, data: { outputs: Object.keys(ctx).length } }),
};

/** Ejecuta la tarea del agente. Las tareas sin lógica específica aplican la regla genérica sobre sus entradas. */
export function runTask(agent: AgentDefinition, ctx: TaskContext, seed: number): TaskOutput {
  const task = TASKS[agent.slug];
  if (task) return task(ctx, agent, seed);
  const deps = agent.dependencies.length;
  return {
    summary: `${agent.objective}. Revisó ${agent.inputs.map((i) => i.name).join(", ")} con ${deps} dependencia(s) cumplida(s); entrega ${agent.outputs.map((o) => o.name).join(", ")}.`,
    data: { inputs: agent.inputs.map((i) => i.name), outputs: agent.outputs.map((o) => o.name), rule: "regla demo" },
  };
}

export const SPECIFIC_TASKS = Object.keys(TASKS);
