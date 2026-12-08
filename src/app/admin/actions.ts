"use server";

import { revalidatePath, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminSessionCookie, adminSessionOptions, isAdminSessionConfigured, issueAdminSession } from "@/lib/admin-session";
import { catalogTag } from "@/lib/catalog-repository";
import { productPath } from "@/lib/store";
import { createAuthClient, getCatalogAccess } from "@/lib/supabase/auth";
import { productImagesBucket } from "@/lib/supabase/config";
import type { CatalogInsert } from "@/lib/supabase/database";

type FormResult = { error: string } | null;
type CategoryResult = { error: string } | { created: string };

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function isProductId(value: unknown): value is string {
  return typeof value === "string" && value.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value);
}

function refreshProduct(id: string) {
  updateTag(catalogTag);
  revalidatePath("/admin");
  revalidatePath(productPath(id));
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

export async function saveProduct(id: string | null, _state: FormResult, form: FormData): Promise<FormResult> {
  const access = await getCatalogAccess();
  if (access.status !== "admin") return { error: "No tienes permiso para editar el catálogo." };
  const { client } = access;

  const name = field(form, "name");
  const category = field(form, "category");
  const description = field(form, "description");
  const price = field(form, "price");
  const badge = field(form, "badge") || null;
  const features = field(form, "features").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!name || name.length > 120 || !category || category.length > 60 || !description || description.length > 2000) {
    return { error: "Revisa el nombre, la categoría y la descripción." };
  }
  if (!/^\d{1,6}(?:[.,]\d{1,2})?$/.test(price)) return { error: "Escribe un precio válido en soles, con hasta dos decimales." };
  if (badge !== null && badge !== "NUEVO" && badge !== "OFERTA") return { error: "Selecciona una etiqueta válida." };
  if (features.length > 12 || features.some((line) => line.length > 160)) {
    return { error: "Usa hasta 12 especificaciones de 160 caracteres como máximo por línea." };
  }

  const slug = id ?? name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-/, "").slice(0, 80).replace(/-$/, "");
  if (!isProductId(slug)) {
    return { error: "El nombre debe contener al menos una letra o un número para crear el enlace." };
  }

  let images: string[] = [];
  if (id) {
    const current = await client.from("catalog_products").select("images").eq("id", id).maybeSingle();
    if (current.error || !current.data) return { error: "No se encontró el producto. Recarga el panel." };
    images = current.data.images;
  }

  const photo = form.get("photo");
  let uploaded: string | undefined;
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > 3 * 1024 * 1024) return { error: "La foto no puede superar 3 MB." };
    const extension = await photoExtension(photo);
    if (!extension) return { error: "Selecciona una foto JPG, PNG o WebP válida." };

    const path = `${slug}/${crypto.randomUUID()}.${extension}`;
    const { error } = await client.storage.from(productImagesBucket).upload(path, photo, {
      contentType: photo.type, cacheControl: "31536000",
    });
    if (error) return { error: "No se pudo subir la foto." };
    uploaded = path;
    images = [path, ...images.slice(1)];
  }
  if (!images.length) return { error: "Selecciona una foto para el producto nuevo." };

  const [soles, cents = ""] = price.replace(",", ".").split(".");
  const values: Omit<CatalogInsert, "id"> = {
    name, category, description, badge, features, images,
    price_cents: Number(soles) * 100 + Number(cents.padEnd(2, "0")),
    published: form.get("published") === "on",
    featured: form.get("featured") === "on",
  };

  const result = id
    ? await client.from("catalog_products").update(values).eq("id", id).select("id").single()
    : await client.from("catalog_products").insert({ id: slug, ...values }).select("id").single();
  if (result.error) {
    if (uploaded && /^[A-Z0-9]{5}$/.test(result.error.code)) await client.storage.from(productImagesBucket).remove([uploaded]);
    if (result.error.code === "23503") return { error: "Selecciona una categoría registrada." };
    return { error: result.error.code === "23505" ? "Ya existe un producto con ese nombre de enlace." : "No se pudo guardar el producto." };
  }

  refreshProduct(slug);
  redirect(`/admin?editar=${encodeURIComponent(slug)}&guardado=1#editor-producto`);
}
