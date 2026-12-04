import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { catalogSessionCookies, getSupabaseConfig } from "./config";
import type { Database } from "./database";

export async function createAuthClient() {
  const config = getSupabaseConfig();
  if (!config) return null;
  // Supabase checks session expiry against the current time.
  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(config.url, config.key, {
    cookieOptions: catalogSessionCookies,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(updates) {
        try {
          for (const { name, value, options } of updates) cookieStore.set(name, value, options);
        } catch {
          // Proxy refreshes cookies for read-only Server Component requests.
        }
      },
    },
  });
}

export async function getCatalogAccess() {
  const client = await createAuthClient();
  if (!client) return { status: "unconfigured" } as const;
  const { data: { user } } = await client.auth.getUser();
  if (!user) return { status: "signed-out" } as const;

  const { data, error } = await client.rpc("is_catalog_admin");
  if (error) return { status: "unavailable" } as const;
  if (!data) return { status: "forbidden" } as const;
  return { status: "admin", client, email: user.email } as const;
}
