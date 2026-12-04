export const productImagesBucket = "product-images";
export const catalogSessionCookies = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };

export function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url && !key) return null;
  if (!url || !key) throw new Error("Configure both SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.");
  if (!key.startsWith("sb_publishable_")) throw new Error("Use the Supabase publishable key, not a privileged key.");

  const endpoint = new URL(url);
  if (!/^https?:$/.test(endpoint.protocol) || endpoint.pathname !== "/" || endpoint.search || endpoint.hash || endpoint.username || endpoint.password) {
    throw new Error("SUPABASE_URL must be the project origin.");
  }
  return { url: endpoint.origin, key };
}
