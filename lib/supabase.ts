import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";

export function getSupabase(): SupabaseClient<Database, "public", "public", Database["public"]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Authentication needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.");
  // @supabase/ssr 0.6's third generic predates Supabase JS's schema-name slot.
  return createBrowserClient<Database>(url, key) as unknown as SupabaseClient<Database, "public", "public", Database["public"]>;
}
