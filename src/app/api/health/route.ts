import { NextResponse } from "next/server";
import { AGENTS } from "@/lib/agents/catalog";
import { anonClient, appEnvironment, supabaseStatus } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Estado verificable: catálogo local y, si hay Supabase, conteo real de agent_definitions vía RLS pública. */
export async function GET() {
  const status = supabaseStatus();
  let dbAgents: number | null = null;
  let dbError: string | null = null;
  const db = anonClient();
  if (db) {
    const { count, error } = await db.from("agent_definitions").select("id", { count: "exact", head: true });
    dbAgents = count ?? null;
    dbError = error ? "No se pudo consultar agent_definitions (¿migraciones aplicadas?)" : null;
  }
  return NextResponse.json({
    success: true,
    data: {
      environment: appEnvironment(),
      catalogAgents: AGENTS.length,
      supabase: { configured: status.configured, host: status.url, agentDefinitions: dbAgents, error: dbError },
      checkedAt: new Date().toISOString(),
    },
    error: null,
  });
}
