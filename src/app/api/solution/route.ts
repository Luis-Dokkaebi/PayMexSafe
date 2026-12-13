import { NextResponse, type NextRequest } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { SolutionRequestSchema } from "@/lib/solution";
import { appEnvironment, serviceClient } from "@/lib/supabase/server";

interface ApiResponse {
  success: boolean;
  data: { stored: boolean } | null;
  error: string | null;
}

const json = (body: ApiResponse, status: number) => NextResponse.json(body, { status });

function sameOrigin(origin: string, host: string | null): boolean {
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && !sameOrigin(origin, req.headers.get("host"))) {
    return json({ success: false, data: null, error: "Origen no permitido" }, 403);
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  if (!rateLimit(`solution:${ip}`, 5, 60 * 60 * 1000)) {
    return json({ success: false, data: null, error: "Demasiadas solicitudes. Intenta más tarde." }, 429);
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ success: false, data: null, error: "Cuerpo inválido" }, 400);
  }
  const parsed = SolutionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return json({ success: false, data: null, error: parsed.error.issues.map((i) => i.message).join(". ") }, 422);
  }
  const db = serviceClient();
  if (!db) {
    return json({ success: false, data: { stored: false }, error: "Backend no conectado: tu solicitud NO fue enviada. Supabase aún no está configurado." }, 503);
  }
  const { company, email, services, description, consent } = parsed.data;
  const { error } = await db.from("solution_requests").insert({ environment: appEnvironment(), company, contact_email: email, services, description, consent });
  if (error) {
    console.error("solution_requests insert failed", { code: error.code });
    return json({ success: false, data: { stored: false }, error: "No pudimos guardar tu solicitud. Intenta más tarde." }, 500);
  }
  return json({ success: true, data: { stored: true }, error: null }, 201);
}
