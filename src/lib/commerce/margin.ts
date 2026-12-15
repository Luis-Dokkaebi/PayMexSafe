/**
 * Simulación de margen unitario de un producto importado. Hipotética: todos los insumos
 * son supuestos del usuario. El IVA de importación se trata como flujo acreditable
 * (si el contribuyente está inscrito), no como costo.
 */
export interface MarginInput {
  unitCostMxn: number;
  freightPerUnitMxn: number;
  igiRate: number;
  dtaRate: number;
  ivaRate: number;
  marketplaceCommission: number;
  marketingPerUnitMxn: number;
  salePriceMxn: number;
}

export interface MarginResult {
  customsValue: number;
  duties: number;
  landedCost: number;
  ivaCashFlow: number;
  commission: number;
  totalCost: number;
  margin: number;
  marginPct: number;
}

export function unitMargin(i: MarginInput): MarginResult {
  if (!(i.salePriceMxn > 0)) throw new Error("El precio de venta debe ser positivo");
  const customsValue = i.unitCostMxn + i.freightPerUnitMxn;
  const duties = customsValue * (i.igiRate + i.dtaRate);
  const landedCost = customsValue + duties;
  const ivaCashFlow = (customsValue + duties) * i.ivaRate;
  const commission = i.salePriceMxn * i.marketplaceCommission;
  const totalCost = landedCost + commission + i.marketingPerUnitMxn;
  const margin = i.salePriceMxn - totalCost;
  return { customsValue, duties, landedCost, ivaCashFlow, commission, totalCost, margin, marginPct: margin / i.salePriceMxn };
}

/** Ejemplo hipotético de la cartera: valores ilustrativos, no precios reales. */
export const WALLET_EXAMPLE: MarginInput = {
  unitCostMxn: 10,
  freightPerUnitMxn: 6,
  igiRate: 0.2,
  dtaRate: 0.008,
  ivaRate: 0.16,
  marketplaceCommission: 0.18,
  marketingPerUnitMxn: 45,
  salePriceMxn: 300,
};
