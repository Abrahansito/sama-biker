"use client";

import { LogIn, Save } from "lucide-react";
import Image from "next/image";
import { startTransition, useActionState, type FormEvent } from "react";
import type { CatalogRow } from "@/lib/supabase/database";
import { saveProduct, signIn } from "./actions";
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
        <LogIn size={17} aria-hidden="true" /> {busy ? "Ingresando…" : "Iniciar sesión"}
      </button>
    </form>
  );
}

export function ProductForm({ product, cover, categories }: { product?: CatalogRow; cover?: string; categories: string[] }) {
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
        <label>Categoría<input name="category" list="admin-categories" maxLength={60} defaultValue={product?.category} required /></label>
        <datalist id="admin-categories">{categories.map((category) => <option key={category} value={category} />)}</datalist>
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
