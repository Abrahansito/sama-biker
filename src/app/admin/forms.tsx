"use client";

import { CircleCheck, Plus, Save } from "lucide-react";
import Image from "next/image";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import type { CatalogRow } from "@/lib/supabase/database";
import { createCategory, saveProduct, signIn } from "./actions";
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

export function ProductForm({ product, cover, categories, allowCustomCategory }: {
  product?: CatalogRow;
  cover?: string;
  categories: string[];
  allowCustomCategory: boolean;
}) {
  const [result, action, busy] = useActionState(saveProduct.bind(null, product?.id ?? null), null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    startTransition(() => action(values));
  }

  return (
    <form className={styles.form} action={action} onSubmit={submit}>
      <div className={styles.formRow}>
        <label>Nombre<input name="name" maxLength={120} defaultValue={product?.name} required /></label>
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
        {allowCustomCategory && <datalist id="admin-categories">{categories.map((category) => <option key={category} value={category} />)}</datalist>}
      </div>
      <div className={styles.formRow}>
        <label>Precio (S/)
          <input name="price" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" maxLength={9}
            defaultValue={product ? (product.price_cents / 100).toFixed(2) : undefined} required />
        </label>
        <label>Etiqueta
          <select name="badge" defaultValue={product?.badge ?? ""}>
            <option value="">Sin etiqueta</option><option>NUEVO</option><option>OFERTA</option>
          </select>
        </label>
      </div>
      <label>Descripción
        <textarea name="description" rows={4} maxLength={2000} defaultValue={product?.description} required />
      </label>
      <label>Especificaciones
        <textarea name="features" rows={3} maxLength={1931} placeholder="Una por línea" defaultValue={product?.features.join("\n")} />
      </label>
      <div className={styles.photo}>
        {cover && <div className={styles.thumbnail}><Image src={cover} alt="Foto principal actual" fill sizes="68px" /></div>}
        <label>Foto principal <span className={styles.muted}>(JPG, PNG o WebP, hasta 3 MB)</span>
          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required={!product} />
        </label>
      </div>
      <div className={styles.visibility}>
        <label><input name="published" type="checkbox" defaultChecked={product?.published} /> Publicado</label>
        <label><input name="featured" type="checkbox" defaultChecked={product?.featured} /> Destacado en Inicio</label>
      </div>
      {result && <p className={styles.error} role="alert">{result.error}</p>}
      <button className={styles.primary} type="submit" disabled={busy}>
        <Save size={17} aria-hidden="true" /> {busy ? "Guardando…" : "Guardar producto"}
      </button>
    </form>
  );
}
