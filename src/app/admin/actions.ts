"use server";

import { revalidatePath, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { saleVoidReasonMaxLength } from "@/lib/admin-sales";
import { adminSessionCookie, adminSessionOptions, isAdminSessionConfigured, issueAdminSession } from "@/lib/admin-session";
import { field, maxPhotoBytes, maxProductPhotos, readProductFields } from "@/lib/catalog-fields";
import { catalogTag } from "@/lib/catalog-repository";
import { productPath } from "@/lib/store";
import { createAuthClient, getCatalogAccess } from "@/lib/supabase/auth";
import { productImagesBucket } from "@/lib/supabase/config";
import type { CatalogInsert } from "@/lib/supabase/database";

type FormResult = { error: string } | null;
type CategoryResult = { error: string } | { created: string };
export type ProductSaveResult = { id: string } | { error: string };
export type SaleInput = { requestId: string; productId: string; quantity: number; unitPriceCents: number };
export type SaleResult = { status: "saved" } | { status: "rejected"; error: string; stock?: number | null } | { status: "unconfirmed"; error: string };

function isProductId(value: unknown): value is string {
  return typeof value === "string" && value.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value);
}

function isSaleId(value: unknown): value is string {
  return typeof value === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
}

function refreshProduct(id: string) {
  updateTag(catalogTag);
  revalidatePath("/admin");
  revalidatePath(productPath(id));
}

export async function recordSale(input: SaleInput): Promise<SaleResult> {
  const access = await getCatalogAccess();
  if (access.status !== "admin") {
    return { status: "unconfirmed", error: "No se pudo comprobar el acceso al panel. Verifica tu sesión antes de reintentar." };
  }

  if (!input || !isSaleId(input.requestId) ||
    !isProductId(input.productId) || !Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 99999 ||
    !Number.isInteger(input.unitPriceCents) || input.unitPriceCents < 0 || input.unitPriceCents > 99999999) {
    return { status: "rejected", error: "Revisa el producto, la cantidad y el precio unitario." };
  }

  const { data, error } = await access.client.rpc("record_catalog_sale", {
    p_request_id: input.requestId,
    p_product_id: input.productId,
    p_quantity: input.quantity,
    p_unit_price_cents: input.unitPriceCents,
  });
  if (!error && data) {
    refreshProduct(input.productId);
    return { status: "saved" };
  }

  if (error?.message === "catalog_sale_stock_unknown") {
    return { status: "rejected", error: "El stock figura como «Por confirmar». No se registró la venta.", stock: null };
  }
  if (error?.message === "catalog_sale_insufficient_stock") {
    const stock = /^\d{1,5}$/.test(error.details ?? "") ? Number(error.details) : undefined;
    return { status: "rejected", error: "Stock insuficiente. No se registró la venta.", stock };
  }
  if (error?.message === "catalog_sale_product_missing") return { status: "rejected", error: "El producto ya no existe. Actualiza la lista de productos." };
  if (error?.message === "catalog_sale_request_conflict") return { status: "rejected", error: "Esta referencia ya está asociada a otra venta. Revisa el historial antes de continuar." };
  if (error?.code === "22023") return { status: "rejected", error: "Revisa la cantidad y el precio unitario." };
  if (error?.code === "42501") return { status: "unconfirmed", error: "No tienes permiso para registrar ventas." };
  if (error?.code === "PGRST202") return { status: "rejected", error: "Aplica la migración de ventas en Supabase antes de registrar." };
  return { status: "unconfirmed", error: "No se pudo confirmar el registro. Reintenta con los mismos datos." };
}

export async function voidSale(id: string, form: FormData): Promise<FormResult> {
  const access = await getCatalogAccess();
  if (access.status !== "admin") return { error: "No tienes permiso para anular ventas." };
  if (!isSaleId(id)) return { error: "La referencia de la venta no es válida." };
  const reason = field(form, "reason");
  if (!reason || reason.length > saleVoidReasonMaxLength) {
    return { error: `Escribe un motivo de hasta ${saleVoidReasonMaxLength} caracteres.` };
  }

  const { data, error } = await access.client.rpc("void_catalog_sale", { p_request_id: id, p_reason: reason });
  if (!error && data) {
    refreshProduct(data);
    return null;
  }
  switch (error?.message) {
    case "catalog_sale_missing": return { error: "No se encontró la venta. Actualiza el historial." };
    case "catalog_sale_restore_product_missing": return { error: "No se puede reponer el stock porque el producto original ya no existe. La venta sigue confirmada." };
    case "catalog_sale_restore_stock_unknown": return { error: "El stock está por confirmar. Actualiza la cantidad en Productos antes de anular la venta." };
    case "catalog_sale_restore_stock_limit": return { error: "La reposición superaría el límite de 99999 unidades. La venta sigue confirmada." };
    case "catalog_sale_void_invalid": return { error: "El motivo de la anulación no es válido." };
  }
  if (error?.code === "42501") return { error: "No tienes permiso para anular ventas." };
  if (error?.code === "PGRST202") return { error: "Aplica la migración de gestión de ventas en Supabase antes de anular." };
  return { error: "No se pudo confirmar la anulación. Consulta el historial o vuelve a intentar." };
}

export async function signIn(_state: FormResult, form: FormData): Promise<FormResult> {
  const client = await createAuthClient();
  if (!client) return { error: "Configura Supabase antes de iniciar sesión." };
  if (!isAdminSessionConfigured()) return { error: "Falta configurar la clave de sesión del panel." };

  const email = field(form, "email");
  const password = form.get("password");
  if (!email || email.length > 254 || typeof password !== "string" || !password || password.length > 1024) {
    return { error: "Ingresa tu correo y contraseña." };
  }

  const login = await client.auth.signInWithPassword({ email, password });
  if (login.error || !login.data.user) return { error: "No se pudo iniciar sesión. Revisa tus credenciales." };

  const access = await client.rpc("is_catalog_admin");
  if (!access.data) {
    await client.auth.signOut({ scope: "local" });
    return { error: access.error ? "No se pudieron comprobar los permisos." : "Esta cuenta no tiene acceso al panel." };
  }

  const session = issueAdminSession(login.data.user.id);
  (await cookies()).set(adminSessionCookie, session.value, adminSessionOptions);
  redirect("/admin");
}

export async function signOut() {
  (await cookies()).set(adminSessionCookie, "", { ...adminSessionOptions, maxAge: 0, expires: new Date(0) });
  const client = await createAuthClient();
  if (client) await client.auth.signOut({ scope: "local" });
  redirect("/admin");
}

export async function createCategory(form: FormData): Promise<CategoryResult> {
  const access = await getCatalogAccess();
  if (access.status !== "admin") return { error: "No tienes permiso para crear categorías." };

  const name = field(form, "name");
  if (!name || name.length > 60) return { error: "Escribe un nombre de hasta 60 caracteres." };

  const { error } = await access.client.from("catalog_categories").insert({ name });
  if (error?.code === "23505") return { error: "Ya existe una categoría con ese nombre." };
  if (error) return { error: "No se pudo guardar la categoría. Recarga el panel e inténtalo de nuevo." };

  revalidatePath("/admin");
  return { created: name };
}

export async function deleteProduct(id: string): Promise<FormResult> {
  const access = await getCatalogAccess();
  if (access.status !== "admin") return { error: "No tienes permiso para eliminar productos." };
  if (!isProductId(id)) return { error: "La referencia del producto no es válida." };

  const { data, error } = await access.client.from("catalog_products").delete().eq("id", id).select("id").maybeSingle();
  if (error?.code === "42501") return { error: "No se pudo eliminar. Comprueba que la migración del catálogo esté aplicada." };
  if (error) return { error: "No se pudo eliminar el producto. Inténtalo de nuevo." };
  if (!data) return { error: "No se encontró el producto. Recarga la lista." };

  refreshProduct(id);
  return null;
}

async function photoExtension(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (file.type === "image/png" && [137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value)) return "png";
  if (file.type === "image/webp" && String.fromCharCode(...bytes.slice(0, 4), ...bytes.slice(8, 12)) === "RIFFWEBP") return "webp";
}

export async function uploadProductPhoto(form: FormData): Promise<{ path: string } | { error: string }> {
  const access = await getCatalogAccess();
  if (access.status !== "admin") return { error: "Tu sesión no permite subir fotos. Vuelve a iniciar sesión." };

  const photo = form.get("photo");
  if (!(photo instanceof File) || !photo.size || photo.size > maxPhotoBytes) {
    return { error: "Selecciona una foto de hasta 3 MB." };
  }
  const extension = await photoExtension(photo);
  if (!extension) return { error: "Selecciona una foto JPG, PNG o WebP válida." };

  const path = `gallery/${crypto.randomUUID()}.${extension}`;
  const { error } = await access.client.storage.from(productImagesBucket).upload(path, photo, {
    contentType: photo.type, cacheControl: "31536000",
  });
  return error ? { error: "No se pudo subir la foto. Inténtalo de nuevo." } : { path };
}

export async function saveProduct(id: string | null, originalStock: number | null, form: FormData): Promise<ProductSaveResult> {
  const access = await getCatalogAccess();
  if (access.status !== "admin") return { error: "No tienes permiso para editar el catálogo." };
  const { client } = access;

  const parsed = readProductFields(form);
  if ("error" in parsed) return parsed;

  const slug = id ?? parsed.values.name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-/, "").slice(0, 80).replace(/-$/, "");
  if (!isProductId(slug)) {
    return { error: "El nombre debe contener al menos una letra o un número para crear el enlace." };
  }

  const images = form.getAll("images");
  if (!images.length || images.length > maxProductPhotos || new Set(images).size !== images.length ||
    !images.every((image): image is string => typeof image === "string")) {
    return { error: `Selecciona entre 1 y ${maxProductPhotos} fotos, incluida la principal.` };
  }

  let currentImages: string[] = [];
  if (id) {
    const current = await client.from("catalog_products").select("images").eq("id", id).maybeSingle();
    if (current.error || !current.data) return { error: "No se encontró el producto. Recarga el panel." };
    currentImages = current.data.images;
  }

  const added = images.filter((image) => !currentImages.includes(image));
  const bucket = client.storage.from(productImagesBucket);
  const checks = await Promise.all(added.map(async (image) => {
    if (!/^gallery\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(jpg|png|webp)$/.test(image)) return false;
    const { data, error } = await bucket.exists(image);
    return !error && data === true;
  }));
  if (checks.includes(false)) {
    return { error: "No se pudo verificar una foto. Recarga el panel o vuelve a añadirla." };
  }

  const values: Omit<CatalogInsert, "id"> = { ...parsed.values, images };

  const result = await client.rpc("save_catalog_product", {
    p_id: slug,
    p_is_new: id === null,
    p_product: values,
    p_code: parsed.internal.code,
    p_purchase_price_cents: parsed.internal.purchase_price_cents,
    p_original_stock: originalStock,
  });
  if (result.error) {
    if (result.error.code === "PGRST202") return { error: "Aplica la migración de datos internos de productos en Supabase antes de guardar." };
    if (result.error.message === "catalog_product_changed") return { error: "El producto o su stock cambió. Recarga la ficha antes de guardar el ajuste de inventario." };
    if (result.error.code === "23503") return { error: "Selecciona una categoría registrada." };
    if (result.error.code === "23514" && !parsed.values.description && result.error.message.includes("catalog_products_description_check")) {
      return { error: "Aplica la migración de descripción opcional en Supabase antes de guardar sin descripción." };
    }
    if (result.error.code === "23505" && result.error.message.includes("catalog_product_internal_code_unique")) {
      return { error: "Ya existe otro producto con ese código." };
    }
    return { error: result.error.code === "23505" ? "Ya existe un producto con ese nombre de enlace." : "No se pudo guardar el producto." };
  }

  if (result.data !== slug) return { error: "No se pudo confirmar el guardado. Revisa la lista de productos antes de reintentar." };
  refreshProduct(slug);
  return { id: result.data };
}
