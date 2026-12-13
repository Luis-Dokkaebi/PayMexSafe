import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface SupabaseStatus {
  configured: boolean;
  url: string | null;
}

/** Estado de configuración sin exponer secretos. */
export function supabaseStatus(): SupabaseStatus {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? null;
  return { configured: Boolean(url && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY), url: url ? new URL(url).host : null };
}

/** Cliente con service_role SOLO en el servidor. Devuelve null si no está configurado. */
export function serviceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Cliente anon en servidor para lecturas públicas sujetas a RLS. */
export function anonClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function appEnvironment(): "demo" | "staging" | "production" {
  const env = process.env.NEXT_PUBLIC_PAYMEX_ENV;
  return env === "staging" || env === "production" ? env : "demo";
}
