/**
 * Lógica del flujo «Proteger mi mercancía» (seguro de transporte de carga).
 * Reglas de Incoterms 2020 sobre quién asume el riesgo y quién contrata seguro.
 * Pay Mex no emite pólizas ni fija primas: solo prepara la solicitud.
 */
import { z } from "zod";

export const INCOTERMS = {
  EXW: { riskToBuyer: "En las instalaciones del vendedor", sellerInsures: false },
  FCA: { riskToBuyer: "Al entregar al transportista designado", sellerInsures: false },
  FOB: { riskToBuyer: "Cuando la mercancía está a bordo del buque en el puerto de embarque", sellerInsures: false },
  CFR: { riskToBuyer: "A bordo en el puerto de embarque (el vendedor paga flete, no seguro)", sellerInsures: false },
  CIF: { riskToBuyer: "A bordo en el puerto de embarque; el vendedor contrata cobertura mínima (cláusulas C)", sellerInsures: true },
  CIP: { riskToBuyer: "Al entregar al primer transportista; el vendedor contrata cobertura amplia (cláusulas A)", sellerInsures: true },
  DAP: { riskToBuyer: "En el lugar de destino, listo para descarga", sellerInsures: false },
  DDP: { riskToBuyer: "En destino, con impuestos pagados por el vendedor", sellerInsures: false },
} as const;

export type Incoterm = keyof typeof INCOTERMS;

export const CargoSchema = z.object({
  goods: z.string().trim().min(3, "Describe la mercancía").max(200),
  valueMxn: z.number().positive("El valor debe ser positivo"),
  origin: z.string().trim().min(2, "Captura el origen"),
  destination: z.string().trim().min(2, "Captura el destino"),
  transport: z.enum(["maritimo", "aereo", "terrestre", "multimodal"]),
  incoterm: z.enum(Object.keys(INCOTERMS) as [Incoterm, ...Incoterm[]]),
  documents: z.array(z.string()).default([]),
});

export type CargoRequest = z.infer<typeof CargoSchema>;

export const CARGO_DOCUMENTS = ["Factura comercial", "Packing list", "BL / AWB / carta porte", "Certificado de origen (si aplica)", "Fotos o inspección previa (si aplica)"] as const;

export interface CargoAssessment {
  buyerBearsTransitRisk: string;
  needsOwnInsurance: boolean;
  advice: string;
  missingDocuments: string[];
  status: "borrador" | "lista_para_enviar";
}

export function assessCargo(req: CargoRequest): CargoAssessment {
  const rule = INCOTERMS[req.incoterm];
  const required = CARGO_DOCUMENTS.slice(0, 3);
  const missing = required.filter((d) => !req.documents.includes(d));
  const needsOwnInsurance = !rule.sellerInsures && !["DAP", "DDP"].includes(req.incoterm);
  return {
    buyerBearsTransitRisk: rule.riskToBuyer,
    needsOwnInsurance,
    advice: rule.sellerInsures
      ? `Con ${req.incoterm} el vendedor contrata un seguro, pero el riesgo pasa a ti antes del tránsito principal. Revisa si la cobertura y la suma asegurada te bastan.`
      : needsOwnInsurance
        ? `Con ${req.incoterm} tú asumes el riesgo durante el tránsito internacional. Conviene cotizar un seguro de carga propio.`
        : `Con ${req.incoterm} el vendedor asume el riesgo hasta destino. Confirma por escrito qué seguro contrató.`,
    missingDocuments: missing,
    status: missing.length === 0 ? "lista_para_enviar" : "borrador",
  };
}
