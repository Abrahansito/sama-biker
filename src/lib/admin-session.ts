import { createHmac, timingSafeEqual } from "node:crypto";
import { catalogSessionCookies } from "./supabase/config";

const idleMs = 15 * 60_000;
export const adminSessionCookie = "samabikers-admin-session";
export const adminSessionOptions = { ...catalogSessionCookies, path: "/admin", maxAge: idleMs / 1000 };
export const supabaseSessionCookiePattern = /^sb-.+-auth-token(?:\.\d+)?$/;

function signingKey() {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  return secret && /^[a-f0-9]{64}$/i.test(secret) ? Buffer.from(secret, "hex") : null;
}

export function isAdminSessionConfigured() {
  return signingKey() !== null;
}

export function issueAdminSession(userId: string, now = Date.now()) {
  const key = signingKey();
  if (!key) throw new Error("Configure ADMIN_SESSION_SECRET with 32 random bytes in hexadecimal.");
  const expiresAt = now + idleMs;
  const payload = `${userId}.${expiresAt}`;
  const signature = createHmac("sha256", key).update(payload).digest("base64url");
  return { value: `${payload}.${signature}`, expiresAt };
}

export function readAdminSession(value: string | undefined, now = Date.now()) {
  if (!value || value.length > 100) return null;
  const match = /^([a-f0-9-]{36})\.(\d{1,16})\.([A-Za-z0-9_-]{43})$/i.exec(value);
  if (!match) return null;
  const [, userId, expiration, signature] = match;
  const expiresAt = Number(expiration);
  const key = signingKey();
  if (!key || !Number.isSafeInteger(expiresAt) || expiresAt <= now) return null;

  const expected = createHmac("sha256", key).update(`${userId}.${expiration}`).digest("base64url");
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  return { userId, expiresAt };
}
