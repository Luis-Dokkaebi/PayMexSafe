/** Publicaciones y perfiles DEMO del marketplace social. Ninguno es real ni está verificado. */
export type PostKind = "busco_proveedor" | "tengo_inventario" | "busco_comprador" | "necesito_cotizacion" | "busco_socio_logistico";

export const POST_LABEL: Record<PostKind, string> = {
  busco_proveedor: "Busco proveedor",
  tengo_inventario: "Tengo inventario",
  busco_comprador: "Busco comprador",
  necesito_cotizacion: "Necesito cotización",
  busco_socio_logistico: "Busco socio logístico",
};

export interface DemoProfile {
  id: string;
  name: string;
  role: "proveedor" | "importador" | "emprendedor" | "influencer" | "tienda" | "operador_logistico";
  city: string;
  category: string;
  moq: number;
  priceRange: string;
  verification: "sin_verificar";
}

export const DEMO_PROFILES: DemoProfile[] = [
  { id: "p1", name: "Taller Demo de Marroquinería (ficticio)", role: "proveedor", city: "Guangzhou, CN", category: "Carteras", moq: 500, priceRange: "8–15 CNY", verification: "sin_verificar" },
  { id: "p2", name: "Fábrica Demo Textil (ficticia)", role: "proveedor", city: "Yiwu, CN", category: "Mochilas", moq: 300, priceRange: "30–55 CNY", verification: "sin_verificar" },
  { id: "p3", name: "Distribuidora Demo Bajío (ficticia)", role: "importador", city: "León, MX", category: "Accesorios", moq: 100, priceRange: "—", verification: "sin_verificar" },
  { id: "p4", name: "Logística Demo Pacífico (ficticia)", role: "operador_logistico", city: "Manzanillo, MX", category: "Consolidación LCL", moq: 1, priceRange: "Por cotización", verification: "sin_verificar" },
];

export const DEMO_POSTS: { id: string; author: string; kind: PostKind; body: string; minutesAgo: number }[] = [
  { id: "f1", author: "Distribuidora Demo Bajío (ficticia)", kind: "busco_proveedor", body: "Busco carteras de piel sintética, 1 000 piezas, entrega antes de marzo.", minutesAgo: 12 },
  { id: "f2", author: "Taller Demo de Marroquinería (ficticio)", kind: "tengo_inventario", body: "Inventario de 2 000 estuches para tarjetas, colores surtidos.", minutesAgo: 47 },
  { id: "f3", author: "Emprendedora demo (ficticia)", kind: "necesito_cotizacion", body: "Necesito cotización de flete LCL Shenzhen–Manzanillo para 3 m³.", minutesAgo: 95 },
  { id: "f4", author: "Logística Demo Pacífico (ficticia)", kind: "busco_socio_logistico", body: "Buscamos socio para última milla en Guadalajara.", minutesAgo: 180 },
];

/** Explicación de coincidencia: criterios visibles, sin puntajes opacos. */
export function explainMatch(p: DemoProfile, wantedCategory: string, maxMoq: number): string[] {
  return [
    p.category.toLowerCase().includes(wantedCategory.toLowerCase()) ? `Categoría coincide: ${p.category}` : `Categoría distinta: ${p.category}`,
    p.moq <= maxMoq ? `Cantidad mínima ${p.moq} ≤ tu máximo ${maxMoq}` : `Cantidad mínima ${p.moq} supera tu máximo ${maxMoq}`,
    `Ubicación: ${p.city}`,
    `Precio de referencia: ${p.priceRange}`,
    "Reputación: sin historial en la plataforma",
    "Verificación: sin verificar (no ha pasado proceso real)",
  ];
}
