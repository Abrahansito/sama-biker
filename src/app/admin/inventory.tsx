"use client";

import { ExternalLink, PackageSearch, Pencil, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatPrice, productPath } from "@/lib/store";
import type { CatalogRow } from "@/lib/supabase/database";
import styles from "./admin.module.css";

export type ProductSummary = Pick<CatalogRow, "id" | "name" | "category" | "price_cents" | "published"> & { cover: string };

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

export function Inventory({ products }: { products: ProductSummary[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const query = normalize(search);
  const visible = products.filter((product) =>
    (status === "all" || (status === "published" ? product.published : !product.published)) &&
    [product.name, product.category, product.id].some((value) => normalize(value).includes(query)),
  );

  return (
    <section className={styles.inventory} aria-labelledby="inventory-title">
      <div className={styles.inventoryHeading}>
        <div><h2 id="inventory-title">Lista de productos</h2><p className={styles.muted} role="status">{visible.length} de {products.length} productos</p></div>
        <div className={styles.filters}>
          <div className={styles.search}>
            <Search size={17} aria-hidden="true" />
            <input type="search" aria-label="Buscar productos" placeholder="Buscar…" value={search} onChange={(event) => setSearch(event.target.value)} />
            {search && <button type="button" aria-label="Limpiar búsqueda" title="Limpiar búsqueda" onClick={() => setSearch("")}><X size={15} aria-hidden="true" /></button>}
          </div>
          <select aria-label="Filtrar por estado" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">Todos los estados</option>
            <option value="published">Publicados</option>
            <option value="hidden">Ocultos</option>
          </select>
        </div>
      </div>

      {visible.length ? (
        <table className={styles.table}>
          <thead><tr><th scope="col">Producto</th><th scope="col" className={styles.categoryColumn}>Categoría</th><th scope="col">Precio</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
          <tbody>
            {visible.map((product) => (
              <tr key={product.id}>
                <th scope="row" className={styles.productColumn}>
                  <div className={styles.productCell}>
                    <div className={styles.productPhoto}><Image src={product.cover} alt="" fill sizes="48px" /></div>
                    <div><span className={styles.productName}>{product.name}</span><span className={styles.mobileCategory}>{product.category}</span></div>
                  </div>
                </th>
                <td className={styles.categoryColumn}>{product.category}</td>
                <td className={styles.priceColumn}>{formatPrice(product.price_cents / 100)}</td>
                <td className={styles.statusColumn}><span className={styles.status} data-published={product.published}>{product.published ? "Publicado" : "Oculto"}</span></td>
                <td className={styles.actionColumn}>
                  <div className={styles.rowActions}>
                    {product.published && (
                      <Link className={styles.iconButton} href={productPath(product.id)} target="_blank" rel="noopener noreferrer" aria-label={`Ver ficha de ${product.name}`} title="Ver ficha pública">
                        <ExternalLink size={16} aria-hidden="true" />
                      </Link>
                    )}
                    <Link className={styles.iconButton} href={`/admin?editar=${encodeURIComponent(product.id)}`} aria-label={`Editar ${product.name}`} title="Editar producto">
                      <Pencil size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className={styles.empty}>
          <PackageSearch size={30} aria-hidden="true" />
          <h3>{products.length ? "No se encontraron productos" : "Aún no hay productos"}</h3>
          {products.length > 0 && <button type="button" className={styles.secondary} onClick={() => { setSearch(""); setStatus("all"); }}>Limpiar filtros</button>}
        </div>
      )}
    </section>
  );
}
