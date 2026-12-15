/**
 * Expediente de DEMOSTRACIÓN. Empresa, proveedor, RFC y cifras son ficticios y sintéticos.
 * Tasas, aranceles y cotizaciones son supuestos para la demo: verificar con fuentes
 * oficiales y con un agente aduanal antes de cualquier decisión real.
 */
import type { Quote, LocalSection } from "../math/sheaf";

export const DEMO_LABEL = "DATOS DEMO — ficticios y sintéticos";

export interface InvoiceLine {
  description: string;
  hsCode: string;
  quantity: number;
  unitPrice: number;
}

export const DEMO_CASE = Object.freeze({
  id: "EXP-DEMO-0001",
  environment: "demo" as const,
  importer: {
    name: "Importadora Demo del Bajío S.A. de C.V. (ficticia)",
    rfc: "IDB200101AB1",
    personType: "moral" as const,
    profile: "importador",
  },
  supplier: { name: "Proveedor Demo Shenzhen Ltd. (ficticio)", country: "CN", city: "Shenzhen", verified: false },
  invoice: {
    number: "INV-DEMO-2026-118",
    currency: "CNY",
    declaredTotal: 558000,
    paymentDays: 75,
    incoterm: "FOB Yantian",
    lines: [
      { description: "Carteras de piel sintética", hsCode: "4202.31", quantity: 12000, unitPrice: 18.5 },
      { description: "Mochilas de poliéster", hsCode: "4202.92", quantity: 6000, unitPrice: 42 },
      { description: "Estuches para tarjetas", hsCode: "4202.32", quantity: 20000, unitPrice: 4.2 },
    ] as InvoiceLine[],
  },
  packingList: { cartons: 760, quantities: [12000, 6000, 20000] },
  billOfLading: { number: "BL-DEMO-55120", pol: "Yantian (CN)", pod: "Manzanillo (MX)", consignee: "Importadora Demo del Bajío" },
  freight: { currency: "USD", amount: 9800, mode: "marítimo FCL 40'", transitDays: 24 },
  route: ["Shenzhen", "Yantian", "Manzanillo", "Guadalajara"],
  taxes: {
    /** Supuesto demo: confirmar tasa vigente en la LIGIE con agente aduanal. */
    igiRate: 0.2,
    dtaRate: 0.008,
    ivaRate: 0.16,
    prvMxn: 290,
    source: "supuesto demo — no es dato oficial",
  },
  quotes: [
    { base: "USD", quote: "MXN", rate: 18.2, source: "sintético demo", asOf: "2026-12-13", kind: "sintetico" },
    { base: "USD", quote: "CNY", rate: 7.25, source: "sintético demo", asOf: "2026-12-13", kind: "sintetico" },
    { base: "CNY", quote: "MXN", rate: 2.515, source: "sintético demo (dato desfasado a propósito)", asOf: "2026-12-12", kind: "sintetico" },
    { base: "USD", quote: "HKD", rate: 7.79, source: "sintético demo", asOf: "2026-12-13", kind: "sintetico" },
    { base: "HKD", quote: "MXN", rate: 2.3363, source: "sintético demo", asOf: "2026-12-13", kind: "sintetico" },
  ] as Quote[],
  localSections: [
    { id: "mx-us", label: "Corredor México–EE.UU.", factors: ["USD"], cov: [[0.0144]], n: 500, kind: "sintetico" },
    { id: "mx-cn", label: "Corredor México–China", factors: ["USD", "CNY"], cov: [[0.0151, 0.0128], [0.0128, 0.0135]], n: 250, kind: "sintetico" },
    { id: "mx-hk", label: "Corredor México–Hong Kong", factors: ["USD", "HKD"], cov: [[0.0145, 0.0144], [0.0144, 0.0146]], n: 250, kind: "sintetico" },
  ] as LocalSection[],
  rates: { MXN: 0.07, USD: 0.04, CNY: 0.015, HKD: 0.04, source: "supuesto demo" },
  riskAppetite: { maxEs99Mxn: 180000, declaredBy: "usuario demo" },
  cargo: {
    lambdaPerShipment: 0.015,
    shipments: 24,
    severityMean: 180000,
    severityCv: 1.8,
    deductible: 15000,
    observedClaims: 0,
  },
  insurerIntegration: null as null | { name: string },
  fxCounterpartyIntegration: null as null | { name: string },
});
