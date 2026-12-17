import "server-only";

import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { products as localProducts, type Product } from "@/data/products";
import { getSupabaseConfig, productImagesBucket } from "./supabase/config";
import type { CatalogRow, Database } from "./supabase/database";

export const catalogTag = "catalog-products";
const publicProductColumns = "id,name,category,price_cents,regular_price_cents,stock_quantity,sizes,colors,badge,description,features,images";

function publicClient() {
  const config = getSupabaseConfig();
  if (!config) return null;
  return createClient<Database>(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function catalogImageUrl(image: string) {
  if (image.startsWith("/imagen/")) return image;
  const config = getSupabaseConfig();
  if (!config) throw new Error("Supabase Storage is not configured.");
  const path = image.split("/").map(encodeURIComponent).join("/");
  return `${config.url}/storage/v1/object/public/${productImagesBucket}/${path}`;
}

function toProduct(row: Omit<CatalogRow, "created_at" | "sort_order" | "featured" | "published">): Product {
  const [cover, ...gallery] = row.images;
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price_cents / 100,
    regularPrice: row.regular_price_cents == null ? undefined : row.regular_price_cents / 100,
    stock: row.stock_quantity ?? undefined,
    sizes: row.sizes,
    colors: row.colors,
    badge: row.badge ?? undefined,
    description: row.description || undefined,
    features: row.features,
    images: [catalogImageUrl(cover), ...gallery.map(catalogImageUrl)],
  };
}

export async function listPublishedProducts(featured = false) {
  "use cache";
  cacheTag(catalogTag);
  cacheLife("minutes");
  const client = publicClient();
  if (!client) return localProducts;

  let query = client.from("catalog_products").select(publicProductColumns).eq("published", true);
  if (featured) query = query.eq("featured", true).limit(8);
  const { data, error } = await query.order("sort_order").order("id");
  if (error) throw new Error("No se pudo cargar el catálogo.");
  return data.map(toProduct);
}

export async function getPublishedProduct(id: string) {
  "use cache";
  cacheTag(catalogTag);
  cacheLife("minutes");
  const client = publicClient();
  if (!client) return localProducts.find((product) => product.id === id);
  const { data, error } = await client.from("catalog_products").select(publicProductColumns).eq("id", id).eq("published", true).maybeSingle();
  if (error) throw new Error("No se pudo cargar el producto.");
  return data ? toProduct(data) : undefined;
}

export async function isPublishedProduct(id: string) {
  const client = publicClient();
  if (!client) return localProducts.some((product) => product.id === id);
  const { data, error } = await client.from("catalog_products").select("id").eq("id", id).eq("published", true).maybeSingle();
  if (error) throw new Error("No se pudo verificar el producto.");
  return Boolean(data);
}
