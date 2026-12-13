/** Validación del formulario «Proteger mi tipo de cambio» (Zod en la frontera). */
import { z } from "zod";

export const CORRIDORS = {
  "mx-us": { label: "México ↔ Estados Unidos", currencies: ["USD"] },
  "mx-cn": { label: "México ↔ China", currencies: ["CNY", "USD"] },
} as const;

export const FxFormSchema = z.object({
  corridor: z.enum(["mx-us", "mx-cn"]),
  currency: z.enum(["USD", "CNY"]),
  amount: z.number().positive("El importe debe ser positivo").max(1e10),
  days: z.number().int().min(1, "Mínimo 1 día").max(730, "Máximo 2 años"),
  supplier: z.string().trim().min(2, "Captura el proveedor").max(120),
  destination: z.string().trim().min(2, "Captura el destino").max(120),
  purpose: z.string().trim().min(3, "Describe el propósito comercial").max(200),
  appetiteMxn: z.number().nonnegative(),
  nu: z.number().min(3).max(200),
  seed: z.number().int().nonnegative(),
});

export type FxForm = z.infer<typeof FxFormSchema>;

export const FX_DEFAULTS: FxForm = {
  corridor: "mx-cn",
  currency: "CNY",
  amount: 558000,
  days: 75,
  supplier: "Proveedor Demo Shenzhen (ficticio)",
  destination: "Guadalajara, Jal.",
  purpose: "Compra de carteras y mochilas para reventa",
  appetiteMxn: 150000,
  nu: 5,
  seed: 2026,
};

export const QUOTE_STATUSES = ["análisis", "solicitud enviada", "cotización recibida", "pendiente de aceptación", "aceptada", "vencida"] as const;
