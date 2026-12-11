"use client";

import { CircleCheck, ExternalLink, PackageSearch, Pencil, ReceiptText, Search, Trash2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { newSaleHref } from "@/lib/admin-sales";
import { isLowStock, lowStockRange, normalizeProductSearch, stockLabel } from "@/lib/catalog-fields";
import { formatPrice, productPath } from "@/lib/store";
import type { CatalogRow } from "@/lib/supabase/database";
import { deleteProduct } from "./actions";
import styles from "./admin.module.css";

export type ProductSummary = Pick<CatalogRow, "id" | "name" | "category" | "price_cents" | "published" | "stock_quantity"> & { cover: string; code: string | null };

function DeleteProductDialog({ product, onCancel, onDeleted }: {
  product: ProductSummary;
  onCancel: () => void;
  onDeleted: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [result, action, busy] = useActionState(async () => {
    const result = await deleteProduct(product.id);
    if (!result) {
      dialog.current?.close();
      onDeleted();
    }
    return result;
  }, null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    cancel.current?.focus();
    return () => element?.close();
  }, []);

  function close() {
    dialog.current?.close();
    onCancel();
  }

  return (
    <dialog className={styles.deleteDialog} ref={dialog} aria-labelledby="delete-product-title" aria-describedby="delete-product-description"
      onCancel={(event) => { event.preventDefault(); if (!busy) close(); }}>
      <h2 id="delete-product-title">Eliminar producto</h2>
      <p id="delete-product-description">Se eliminará <strong>{product.name}</strong> del catálogo. Esta acción no se puede deshacer.</p>
      <form action={action}>
        {result && <p className={styles.error} role="alert">{result.error}</p>}
        <div className={styles.dialogActions}>
          <button type="button" className={styles.secondary} onClick={close} disabled={busy} ref={cancel}>Cancelar</button>
          <button type="submit" className={styles.primary} disabled={busy}>
            <Trash2 size={16} aria-hidden="true" /> {busy ? "Eliminando…" : "Eliminar producto"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function Inventory({ products }: { products: ProductSummary[] }) {
  const searchField = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [selected, setSelected] = useState<ProductSummary | null>(null);
  const [deleted, setDeleted] = useState("");
  const query = normalizeProductSearch(search);
  const visible = products.filter((product) =>
    (status === "all" || (status === "published" ? product.published : !product.published)) &&
    (!lowStockOnly || isLowStock(product.stock_quantity)) &&
    [product.name, product.code ?? "", product.category, product.id].some((value) => normalizeProductSearch(value).includes(query)),
  );

  return (
    <section className={styles.inventory} aria-labelledby="inventory-title">
      <div className={styles.inventoryHeading}>
        <div><h2 id="inventory-title">Lista de productos</h2><p className={styles.muted} role="status">{visible.length} de {products.length} productos</p></div>
        <div className={styles.filters}>
          <div className={styles.search}>
            <Search size={17} aria-hidden="true" />
            <input ref={searchField} type="search" aria-label="Buscar productos" placeholder="Nombre o código" value={search} onChange={(event) => setSearch(event.target.value)} />
            {search && <button type="button" aria-label="Limpiar búsqueda" title="Limpiar búsqueda" onClick={() => setSearch("")}><X size={15} aria-hidden="true" /></button>}
          </div>
          <select aria-label="Filtrar por estado" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">Todos los estados</option>
            <option value="published">Publicados</option>
            <option value="hidden">Ocultos</option>
          </select>
          <label className={styles.stockFilter} title={`De ${lowStockRange.min} a ${lowStockRange.max} unidades`}>
            <input type="checkbox" checked={lowStockOnly} onChange={(event) => setLowStockOnly(event.target.checked)} /> Stock bajo
          </label>
        </div>
      </div>
      {deleted && <p className={`${styles.saved} ${styles.inventoryNotice}`} role="status"><CircleCheck size={17} aria-hidden="true" /> Se eliminó «{deleted}».</p>}

      {visible.length ? (
        <table className={`${styles.table} ${styles.productTable}`} aria-labelledby="inventory-title">
          <thead><tr><th scope="col">Código</th><th scope="col">Producto</th><th scope="col" className={styles.categoryColumn}>Categoría</th><th scope="col">Precio</th><th scope="col">Stock</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
          <tbody>
            {visible.map((product) => (
              <tr key={product.id}>
                <td className={styles.codeColumn}><span className={styles.mobileCellLabel} aria-hidden="true">Código</span>{product.code ?? "Sin código"}</td>
                <th scope="row" className={styles.productColumn}>
                  <div className={styles.productCell}>
                    <div className={styles.productPhoto}><Image src={product.cover} alt="" fill sizes="48px" /></div>
                    <div>
                      <span className={styles.productName}>{product.name}</span>
                      <span className={styles.mobileCategory}>{product.category}</span>
                    </div>
                  </div>
                </th>
                <td className={styles.categoryColumn}>{product.category}</td>
                <td className={styles.priceColumn}><span className={styles.mobileCellLabel} aria-hidden="true">Precio</span>{formatPrice(product.price_cents / 100)}</td>
                <td className={styles.stockColumn} data-low={isLowStock(product.stock_quantity)}><span className={styles.mobileCellLabel} aria-hidden="true">Stock</span>{stockLabel(product.stock_quantity)}</td>
                <td className={styles.statusColumn}><span className={styles.status} data-published={product.published}>{product.published ? "Publicado" : "Oculto"}</span></td>
                <td className={styles.actionColumn}>
                  <div className={styles.rowActions}>
                    <Link className={styles.iconButton} href={newSaleHref(product.id)} aria-label={`Registrar venta de ${product.name}`} title="Registrar venta">
                      <ReceiptText size={16} aria-hidden="true" />
                    </Link>
                    {product.published && (
                      <Link className={styles.iconButton} href={productPath(product.id)} target="_blank" rel="noopener noreferrer" aria-label={`Ver ficha de ${product.name}`} title="Ver ficha pública">
                        <ExternalLink size={16} aria-hidden="true" />
                      </Link>
                    )}
                    <Link className={styles.iconButton} href={`/admin?editar=${encodeURIComponent(product.id)}`} aria-label={`Editar ${product.name}`} title="Editar producto">
                      <Pencil size={16} aria-hidden="true" />
                    </Link>
                    <button type="button" className={`${styles.iconButton} ${styles.deleteIcon}`} aria-label={`Eliminar ${product.name}`}
                      title="Eliminar producto" onClick={() => setSelected(product)}>
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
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
          {products.length > 0 && <button type="button" className={styles.secondary} onClick={() => { setSearch(""); setStatus("all"); setLowStockOnly(false); }}>Limpiar filtros</button>}
        </div>
      )}
      {selected && <DeleteProductDialog product={selected} onCancel={() => setSelected(null)} onDeleted={() => {
        setDeleted(selected.name);
        setSelected(null);
        searchField.current?.focus({ preventScroll: true });
      }} />}
    </section>
  );
}
