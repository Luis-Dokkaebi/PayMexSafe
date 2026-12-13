/** Etapas del proceso extremo a extremo. 1–21 vienen del requerimiento; 22 es diseño nuevo. */
export interface Stage {
  n: number;
  name: string;
  /** Pantalla que muestra el teléfono mientras la etapa está activa. */
  phone: "expediente" | "documentos" | "fx" | "riesgo" | "safe" | "aprobacion" | "reporte" | "oportunidad";
  newDesign?: boolean;
}

export const STAGES: readonly Stage[] = Object.freeze([
  { n: 1, name: "Recepción del expediente del importador", phone: "expediente" },
  { n: 2, name: "Validación de identidad y organización", phone: "expediente" },
  { n: 3, name: "Ingesta y clasificación de documentos", phone: "documentos" },
  { n: 4, name: "Extracción OCR", phone: "documentos" },
  { n: 5, name: "Validación semántica de factura y mercancía", phone: "documentos" },
  { n: 6, name: "Identificación de moneda, valor y vencimiento", phone: "fx" },
  { n: 7, name: "Validación de proveedor y contraparte", phone: "expediente" },
  { n: 8, name: "Análisis de país de origen/destino", phone: "riesgo" },
  { n: 9, name: "Revisión geopolítica y regulatoria", phone: "riesgo" },
  { n: 10, name: "Evaluación logística y de ruta", phone: "riesgo" },
  { n: 11, name: "Cálculo de costo puesto en destino", phone: "riesgo" },
  { n: 12, name: "Construcción de exposición cambiaria", phone: "fx" },
  { n: 13, name: "Modelación de escenarios de FX y coherencia estructural", phone: "fx" },
  { n: 14, name: "Cálculo actuarial de frecuencia/severidad", phone: "riesgo" },
  { n: 15, name: "Monte Carlo, VaR, Expected Shortfall y stress testing", phone: "fx" },
  { n: 16, name: "Concentración, correlación, liquidez y contraparte", phone: "riesgo" },
  { n: 17, name: "Evaluación de alternativas de cobertura", phone: "safe" },
  { n: 18, name: "Seguro de carga y cobertura cambiaria (productos separados)", phone: "safe" },
  { n: 19, name: "Validación de reservas/capital (solo analítico)", phone: "riesgo" },
  { n: 20, name: "Compliance y aprobaciones humanas", phone: "aprobacion" },
  { n: 21, name: "Reporte, auditoría y conciliación", phone: "reporte" },
  { n: 22, name: "Oportunidad comercial y Pay Mex Solution", phone: "oportunidad", newDesign: true },
]);
