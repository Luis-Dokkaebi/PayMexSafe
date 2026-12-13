import { z } from "zod";

export const SERVICES = [
  { id: "marketing", name: "Marketing digital y growth", free: "Diagnóstico básico de canales (1 sesión)", paid: "Plan y ejecución de campañas", weeks: "4–8 semanas" },
  { id: "investigacion", name: "Investigación de mercado y decisiones con datos", free: "Checklist de fuentes y métricas", paid: "Estudio con fuentes, fechas y metodología", weeks: "3–6 semanas" },
  { id: "demanda", name: "Inteligencia de demanda y tendencias", free: "—", paid: "Tablero con fuentes y fechas verificables", weeks: "3–5 semanas" },
  { id: "software", name: "Desarrollo de software dinámico", free: "Revisión de arquitectura (1 hora)", paid: "Desarrollo por entregables", weeks: "6–16 semanas" },
  { id: "agentes", name: "Automatización con agentes especializados", free: "Mapa de procesos automatizables", paid: "Agentes con políticas, pruebas, versionado y rollback", weeks: "6–12 semanas" },
  { id: "ocr", name: "OCR y gestión documental", free: "Prueba con 5 documentos demo", paid: "Flujo OCR con validación semántica", weeks: "4–8 semanas" },
  { id: "integraciones", name: "Integraciones y dashboards", free: "—", paid: "Integraciones vía APIs oficiales y tableros", weeks: "3–8 semanas" },
  { id: "comercio", name: "Consultoría de comercio internacional", free: "Checklist documental por operación", paid: "Acompañamiento por expediente", weeks: "Por operación" },
  { id: "riesgo", name: "Análisis de costos, FX y riesgo", free: "Simuladores Pay Mex Safe (demo)", paid: "Análisis con datos de mercado reales y revisión humana", weeks: "2–4 semanas" },
  { id: "pymes", name: "Diseño de flujos de operación para PYMES", free: "Diagnóstico básico", paid: "Rediseño e implementación", weeks: "4–10 semanas" },
] as const;

export type ServiceId = (typeof SERVICES)[number]["id"];

export const SolutionRequestSchema = z.object({
  company: z.string().trim().min(2, "Nombre de empresa muy corto").max(160),
  email: z.email("Correo inválido").max(200),
  services: z.array(z.enum(SERVICES.map((s) => s.id) as [ServiceId, ...ServiceId[]])).min(1, "Elige al menos un servicio").max(10),
  description: z.string().trim().min(10, "Cuéntanos un poco más (mínimo 10 caracteres)").max(2000),
  consent: z.literal(true, { error: "Necesitamos tu consentimiento para contactarte" }),
  website: z.string().max(0).optional(), // honeypot anti-spam
});

export type SolutionRequest = z.infer<typeof SolutionRequestSchema>;
