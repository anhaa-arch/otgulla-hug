import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/config";
import type { Database } from "./database.types";

export function createClient() {
  if (!isSupabaseConfigured()) return null;
  const cookieStore = cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // called from a Server Component — middleware refreshes sessions
        }
      },
    },
  });
}

/** Service-role client — server only, bypasses RLS. Never import in client code. */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  // lazy import to avoid bundling service role into client paths
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { createClient: createSb } = require("@supabase/supabase-js") as typeof import("@supabase/supabase-js");
  return createSb<Database>(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
