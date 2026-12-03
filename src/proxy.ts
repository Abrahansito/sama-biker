import { NextResponse, type NextRequest } from "next/server";
import { products } from "@/data/products";

const productIds = new Set(products.map(({ id }) => id));

export function proxy(request: NextRequest) {
  const segment = request.nextUrl.pathname.split("/")[2];
  try {
    if (productIds.has(decodeURIComponent(segment))) return NextResponse.next();
  } catch {
    // A malformed URL segment cannot identify a catalog product.
  }

  const destination = request.nextUrl.clone();
  destination.pathname = "/404";
  return NextResponse.rewrite(destination, { status: 404 });
}

export const config = { matcher: "/producto/:id" };
