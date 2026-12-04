import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isPublishedProduct } from "@/lib/catalog-repository";
import { catalogSessionCookies, getSupabaseConfig } from "@/lib/supabase/config";

async function refreshAdminSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const settings = getSupabaseConfig();
  if (settings && request.cookies.getAll().some(({ name }) => /^sb-.+-auth-token(?:\.\d+)?$/.test(name))) {
    const client = createServerClient(settings.url, settings.key, {
      cookieOptions: catalogSessionCookies,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(updates, headers) {
          for (const { name, value } of updates) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of updates) response.cookies.set(name, value, options);
          for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
        },
      },
    });
    await client.auth.getClaims();
  }
  if (!response.headers.has("Cache-Control")) response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return refreshAdminSession(request);

  let id = "";
  try {
    id = decodeURIComponent(pathname.split("/")[2]);
  } catch {
    // A malformed URL segment cannot identify a catalog product.
  }

  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(id) && id.length <= 80) {
    try {
      if (await isPublishedProduct(id)) return NextResponse.next();
    } catch {
      return new NextResponse("El catálogo no está disponible por el momento.", {
        status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
  }

  const destination = request.nextUrl.clone();
  destination.pathname = "/404";
  return NextResponse.rewrite(destination, { status: 404 });
}

export const config = { matcher: ["/producto/:id", "/admin/:path*"] };
