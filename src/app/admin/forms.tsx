"use client";

import { CircleCheck, Plus, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { maxProductCodeLength, maxProductDescriptionLength, readProductFields } from "@/lib/catalog-fields";
import type { CatalogRow, ProductInternalRow } from "@/lib/supabase/database";
import { createCategory, saveProduct, signIn, uploadProductPhoto, type ProductSaveResult } from "./actions";
import { ProductPhotos, type ProductPhoto } from "./product-photos";
import styles from "./admin.module.css";

export function LoginForm() {
  const [result, action, busy] = useActionState(signIn, null);
  return (
    <form className={styles.form} action={action}>
      <label>Correo
        <input type="email" name="email" autoComplete="username" maxLength={254} required />
      </label>
      <label>Contraseña
        <input type="password" name="password" autoComplete="current-password" maxLength={1024} required />
      </label>
      {result && <p className={styles.error} role="alert">{result.error}</p>}
      <button className={styles.primary} type="submit" disabled={busy}>
        {busy ? "Ingresando…" : "Iniciar sesión"}
      </button>
    </form>
  );
}

export function CategoryForm() {
  const [name, setName] = useState("");
  const [result, action, busy] = useActionState(async (_: Awaited<ReturnType<typeof createCategory>> | null, form: FormData) => {
    const result = await createCategory(form);
    if ("created" in result) setName("");
    return result;
  }, null);

  return (
    <form action={action} className={`${styles.form} ${styles.categoryForm}`}>
      <label>Nombre de la categoría
        <input name="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} readOnly={busy} required />
      </label>
      <button className={styles.primary} type="submit" disabled={busy}>
        <Plus size={17} aria-hidden="true" /> {busy ? "Creando…" : "Crear categoría"}
      </button>
      {result && ("error" in result ? (
        <p className={styles.error} role="alert">{result.error}</p>
      ) : (
        <p className={styles.saved} role="status"><CircleCheck size={17} aria-hidden="true" /> Se creó «{result.created}».</p>
      ))}
    </form>
  );
}

export function ProductForm({ product, imageUrls, categories, allowCustomCategory }: {
  product?: CatalogRow & { internal: Pick<ProductInternalRow, "code" | "purchase_price_cents"> | null };
  imageUrls: string[];
  categories: string[];
  allowCustomCategory: boolean;
}) {
  const router = useRouter();
  const [photos, setPhotos] = useState<ProductPhoto[]>(() => product?.images.map((path, index) => (
    { id: path, path, src: imageUrls[index] }
  )) ?? []);
  const [formVersion, setFormVersion] = useState(0);
  const codeField = useRef<HTMLInputElement>(null);
  const uploaded = useRef(new Map<File, string>());
  const originalStock = useRef(product?.stock_quantity ?? null);
  const [progress, setProgress] = useState("");
  const [result, action, busy] = useActionState(async (_state: ProductSaveResult | null, values: FormData) => {
    const parsed = readProductFields(values);
    if ("error" in parsed) return parsed;
    if (!photos.length) return { error: "Agrega al menos una foto principal." };

    // One request per file keeps each upload within the hosting payload limit.
    try {
      for (const [index, photo] of photos.entries()) {
        if ("path" in photo) {
          values.append("images", photo.path);
          continue;
        }
        let path = uploaded.current.get(photo.file);
        if (!path) {
          setProgress(`Subiendo foto ${index + 1} de ${photos.length}…`);
          const file = new FormData();
          file.set("photo", photo.file);
          const result = await uploadProductPhoto(file);
          if ("error" in result) return result;
          path = result.path;
          uploaded.current.set(photo.file, path);
        }
        values.append("images", path);
      }
    } catch {
      return { error: "No se pudo completar la subida. Comprueba tu conexión e inténtalo de nuevo." };
    } finally {
      setProgress("");
    }

    let saved: ProductSaveResult;
    try {
      saved = await saveProduct(product?.id ?? null, originalStock.current, values);
    } catch {
      return { error: "No se pudo confirmar el guardado. Revisa la lista de productos antes de reintentar." };
    }

    if ("error" in saved) return saved;
    if (product) {
      router.push(`/admin?editar=${encodeURIComponent(saved.id)}&guardado=1#editor-producto`);
      return null;
    }

    uploaded.current.clear();
    setPhotos([]);
    setFormVersion((version) => version + 1);
    return saved;
  }, null);

  useEffect(() => {
    if (!busy && result && "id" in result) codeField.current?.focus();
  }, [busy, result]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = new FormData(event.currentTarget);
    startTransition(() => action(values));
  }

  return (
    <form className={styles.form} action={action} onSubmit={submit}>
      {result && "id" in result && <p className={styles.saved} role="status"><CircleCheck size={17} aria-hidden="true" /> Producto creado correctamente</p>}
      <fieldset key={formVersion} className={styles.productFields} disabled={busy}>
        <div className={styles.formRow}>
          <label>Código de producto<input ref={codeField} name="code" maxLength={maxProductCodeLength} defaultValue={product?.internal?.code ?? undefined} /></label>
          <label>Nombre<input name="name" maxLength={120} defaultValue={product?.name} required /></label>
        </div>
        <div className={styles.formRow}>
          <label>Categoría
            {allowCustomCategory ? (
              <input name="category" list="admin-categories" maxLength={60} defaultValue={product?.category} required />
            ) : (
              <select name="category" defaultValue={product?.category ?? ""} required>
                <option value="" disabled>Selecciona una categoría</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            )}
          </label>
          <label>Etiqueta
            <select name="badge" defaultValue={product?.badge ?? ""}>
              <option value="">Sin etiqueta</option><option>NUEVO</option><option>OFERTA</option>
            </select>
          </label>
          {allowCustomCategory && <datalist id="admin-categories">{categories.map((category) => <option key={category} value={category} />)}</datalist>}
        </div>
        <div className={styles.formRow}>
          <label>Precio de venta (S/)
            <input name="price" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" maxLength={9}
              defaultValue={product ? (product.price_cents / 100).toFixed(2) : undefined} required />
          </label>
          <label>Precio de compra (S/)
            <input name="purchasePrice" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" maxLength={9}
              defaultValue={product?.internal?.purchase_price_cents != null ? (product.internal.purchase_price_cents / 100).toFixed(2) : undefined} />
            <span className={styles.muted}>Solo para el administrador.</span>
          </label>
        </div>
        <div className={styles.formRow}>
          <label>Precio anterior (S/)
            <input name="regularPrice" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" maxLength={9}
              placeholder="Sin oferta" defaultValue={product?.regular_price_cents != null ? (product.regular_price_cents / 100).toFixed(2) : undefined} />
          </label>
          <label>Stock (unidades)
            <input name="stock" type="number" inputMode="numeric" min={0} max={99999} step={1}
              placeholder="Sin confirmar" defaultValue={product?.stock_quantity ?? undefined} />
            <span className={styles.muted}>0 = agotado. Vacío = por confirmar.</span>
          </label>
        </div>
        <div className={styles.formRow}>
          <label>Tallas
            <input name="sizes" maxLength={502} placeholder="S, M, L, XL" defaultValue={product?.sizes?.join(", ")} />
          </label>
          <label>Colores
            <input name="colors" maxLength={502} placeholder="Rojo, Azul, Verde" defaultValue={product?.colors?.join(", ")} />
          </label>
        </div>
        <label>Descripción (opcional)
          <textarea name="description" rows={4} maxLength={maxProductDescriptionLength} defaultValue={product?.description} />
        </label>
        <label>Especificaciones
          <textarea name="features" rows={3} maxLength={1931} placeholder="Una por línea" defaultValue={product?.features.join("\n")} />
        </label>
        <ProductPhotos photos={photos} onChange={(next) => {
          const retained = new Set(next.flatMap((photo) => "file" in photo ? [photo.file] : []));
          uploaded.current.forEach((_, file) => { if (!retained.has(file)) uploaded.current.delete(file); });
          setPhotos(next);
        }} />
        <div className={styles.visibility}>
          <label><input name="published" type="checkbox" defaultChecked={product?.published} /> Publicado</label>
          <label><input name="featured" type="checkbox" defaultChecked={product?.featured} /> Destacado en Inicio</label>
        </div>
      </fieldset>
      {result && "error" in result && <p className={styles.error} role="alert">{result.error}</p>}
      {progress && <p className={styles.muted} role="status">{progress}</p>}
      <button className={styles.primary} type="submit" disabled={busy}>
        <Save size={17} aria-hidden="true" /> {busy ? "Guardando…" : "Guardar producto"}
      </button>
    </form>
  );
}
