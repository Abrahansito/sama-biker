"use client";

import { Check, PackageSearch, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { normalizeProductSearch, priceInCents } from "@/lib/catalog-fields";
import { formatPrice } from "@/lib/store";
import type { CatalogRow, ProductInternalRow } from "@/lib/supabase/database";
import { recordSale, type SaleInput, type SaleResult } from "./actions";
import styles from "./admin.module.css";

type SaleProduct = Pick<CatalogRow, "id" | "name" | "price_cents" | "stock_quantity"> & {
  internal: Pick<ProductInternalRow, "code" | "purchase_price_cents"> | null;
};

function stockLabel(stock: number | null) {
  if (stock === null) return "Por confirmar";
  if (stock === 0) return "Agotado";
  return `${stock} ${stock === 1 ? "unidad" : "unidades"}`;
}

export function SaleForm({ products }: { products: SaleProduct[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [productId, setProductId] = useState("");
  const [quantityInput, setQuantityInput] = useState("1");
  const [priceInput, setPriceInput] = useState("");
  const [stockOverrides, setStockOverrides] = useState<Record<string, number | null>>({});
  const [result, setResult] = useState<SaleResult | null>(null);
  const [attempt, setAttempt] = useState<SaleInput | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const focusAfterSelection = useRef(false);
  const searchField = useRef<HTMLInputElement>(null);
  const quantityField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!focusAfterSelection.current) return;
    focusAfterSelection.current = false;
    (productId ? quantityField.current : searchField.current)?.focus();
  }, [productId]);

  const product = products.find(({ id }) => id === productId);
  const query = normalizeProductSearch(search);
  const matches = product ? [] : products.filter(({ name, internal }) =>
    [name, internal?.code ?? ""].some((value) => normalizeProductSearch(value).includes(query)),
  );
  const productStock = ({ id, stock_quantity }: SaleProduct) => Object.hasOwn(stockOverrides, id) ? stockOverrides[id] : stock_quantity;
  const stock = product ? productStock(product) : null;
  const quantity = /^\d{1,5}$/.test(quantityInput) ? Number(quantityInput) : 0;
  const price = priceInCents(priceInput.trim());
  const cost = product?.internal?.purchase_price_cents;
  const difference = cost != null && price !== null ? price - cost : null;
  const total = price !== null && quantity > 0 ? formatPrice(quantity * price / 100) : "—";
  const canSubmit = price !== null && stock !== null && quantity > 0 && quantity <= stock;
  const stockNotice = stock === null ? "Confirma el stock en Productos antes de registrar la venta."
    : stock === 0 ? "No hay existencias de este producto."
    : quantity > stock ? `Stock insuficiente. Cantidad disponible: ${stock}.` : "";

  function selectProduct(next?: SaleProduct) {
    focusAfterSelection.current = true;
    setResult(null);
    setQuantityInput("1");
    setPriceInput(next ? (next.price_cents / 100).toFixed(2) : "");
    setProductId(next?.id ?? "");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || result?.status === "saved" || !product) return;
    let input = attempt;
    if (!input) {
      if (!canSubmit || price === null) return;
      input = { requestId: crypto.randomUUID(), productId: product.id, quantity, unitPriceCents: price };
    }

    submitting.current = true;
    setAttempt(input);
    setBusy(true);
    setResult(null);
    try {
      const outcome = await recordSale(input);
      setResult(outcome);
      if (outcome.status === "saved") {
        router.replace("/admin?ventas=1&guardado=1");
      } else if (outcome.status === "rejected") {
        setAttempt(null);
        const available = outcome.stock;
        if (available !== undefined) setStockOverrides((current) => ({ ...current, [product.id]: available }));
      }
    } catch {
      setResult({ status: "unconfirmed", error: "No se pudo confirmar el registro. Reintenta con los mismos datos." });
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (!products.length) return (
    <div className={styles.empty}><PackageSearch size={30} aria-hidden="true" /><h2>No hay productos para vender</h2></div>
  );

  return (
    <form className={styles.form} onSubmit={submit}>
      <fieldset className={styles.productFields} disabled={busy || attempt !== null}>
        {product ? (
          <>
            <div className={styles.saleSelection}>
              <div>
                <span className={styles.productName}>{product.name}</span>
                {product.internal?.code && <span className={styles.productCode}>{product.internal.code}</span>}
                <p className={styles.muted}>Stock: <strong>{stockLabel(stock)}</strong></p>
              </div>
              <button type="button" className={styles.secondary} onClick={() => selectProduct()}>Cambiar producto</button>
            </div>
            <div className={styles.formRow}>
              <label>Cantidad
                <input ref={quantityField} name="quantity" type="number" min={1} max={99999} step={1} inputMode="numeric" required
                  value={quantityInput} onChange={(event) => { setQuantityInput(event.target.value); setResult(null); }} />
              </label>
              <label>Precio unitario final (S/)
                <input name="unitPrice" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" maxLength={9} required
                  value={priceInput} onChange={(event) => { setPriceInput(event.target.value); setResult(null); }} />
              </label>
            </div>
          </>
        ) : (
          <>
            <label>Buscar producto
              <span className={styles.saleSearch}><Search size={17} aria-hidden="true" />
                <input ref={searchField} type="search" placeholder="Nombre o código" value={search} onChange={(event) => setSearch(event.target.value)} />
              </span>
            </label>
            {matches.length ? (
              <ul className={styles.saleMatches} aria-label="Productos encontrados">
                {matches.map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => selectProduct(item)}>
                      <span><strong>{item.name}</strong>{item.internal?.code && <span className={styles.productCode}>{item.internal.code}</span>}</span>
                      <span className={styles.saleMatchDetails}><strong>{formatPrice(item.price_cents / 100)}</strong><span className={styles.muted}>{stockLabel(productStock(item))}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className={styles.muted} role="status">No se encontraron productos.</p>}
          </>
        )}
      </fieldset>
      {product && (
        <>
          <dl className={styles.saleTotals} aria-label="Importes de la venta">
            {cost != null && <div><dt>Precio de compra</dt><dd>{formatPrice(cost / 100)}</dd></div>}
            {cost != null && <div><dt>Diferencia por unidad</dt><dd data-negative={difference !== null && difference < 0}>{difference === null ? "—" : formatPrice(difference / 100)}</dd></div>}
            <div className={styles.saleTotal}><dt>Total</dt><dd><output>{total}</output></dd></div>
          </dl>
          {stockNotice && <p className={styles.muted}>{stockNotice}</p>}
          {result && result.status !== "saved" && <p className={styles.error} role="alert">{result.error}</p>}
          {result?.status === "saved" && <p className={styles.saved} role="status">Venta registrada. Stock actualizado.</p>}
          <button type="submit" className={styles.primary} disabled={busy || result?.status === "saved" || (!attempt && !canSubmit)}>
            <Check size={17} aria-hidden="true" /> {busy ? "Confirmando…" : attempt ? "Reintentar confirmación" : "Confirmar venta"}
          </button>
        </>
      )}
    </form>
  );
}
