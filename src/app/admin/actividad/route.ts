import { NextResponse } from "next/server";
import { adminSessionCookie, adminSessionOptions, issueAdminSession } from "@/lib/admin-session";
import { getCatalogAccess } from "@/lib/supabase/auth";

const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  // A cross-origin form cannot send this header.
  if (request.headers.get("x-admin-activity") !== "1") return new Response(null, { status: 403, headers });

  const access = await getCatalogAccess();
  if (access.status !== "admin") {
    return new Response(null, { status: access.status === "unavailable" ? 503 : 401, headers });
  }

  const session = issueAdminSession(access.userId);
  const response = NextResponse.json({ remainingMs: session.expiresAt - Date.now() }, { headers });
  response.cookies.set(adminSessionCookie, session.value, adminSessionOptions);
  return response;
}
