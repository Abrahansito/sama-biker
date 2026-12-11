import type { SupabaseClient } from "@supabase/supabase-js";
import { ArrowLeft, ChevronLeft, ChevronRight, CircleCheck, Package, Plus, ReceiptText, Search, Wallet } from "lucide-react";
import Link from "next/link";
import { newSaleHref, readSaleFilters, saleSearchMaxLength, salesHref, salesPageHref, salesPageSize } from "@/lib/admin-sales";
import { formatPrice } from "@/lib/store";
import type { Database } from "@/lib/supabase/database";
import { SaleForm } from "./sale-form";
import { Stats } from "./stats";
import { VoidSale } from "./void-sale";
import styles from "./admin.module.css";

const saleDate = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" });
const saleMoney = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

function formatTotalCents(total: string) {
  const cents = BigInt(total);
  const divisor = BigInt(100);
  const fraction = (cents % divisor).toString().padStart(2, "0");
  return saleMoney.formatToParts(cents / divisor).map((part) => part.type === "fraction" ? fraction : part.value).join("");
}

export async function Sales({ client, params }: {
  client: SupabaseClient<Database>;
  params: Record<string, string | string[] | undefined>;
}) {
  if (params.nuevo === "1") {
    const { data, error } = await client.from("catalog_products")
      .select("id,name,price_cents,stock_quantity,internal:catalog_product_internal(code,purchase_price_cents)").order("name").order("id");
    const initialProduct = data?.find(({ id }) => id === params.producto);

    return (
      <section className={styles.editor} aria-labelledby="new-sale-title">
        <Link className={styles.backLink} href={salesHref}><ArrowLeft size={16} aria-hidden="true" /> Volver a ventas</Link>
        <div className={styles.pageHeader}><h1 id="new-sale-title">Nueva venta</h1></div>
        {error ? (
          <p className={styles.error} role="alert">{error.code === "PGRST200" ? "Aplica la migración de datos internos de productos en Supabase." : "No se pudieron cargar los productos."}</p>
        ) : (
          <>
            {params.producto && !initialProduct && <p className={styles.error} role="alert">No se encontró el producto seleccionado.</p>}
            <div className={styles.editorBody}><SaleForm key={initialProduct?.id ?? "new"} products={data} initialProduct={initialProduct} /></div>
          </>
        )}
      </section>
    );
  }

  const { filters, error: filterError } = readSaleFilters(params);
  const currentPage = typeof params.pagina === "string" && /^[1-9]\d{0,4}$/.test(params.pagina) ? Number(params.pagina) : 1;
  const filtered = Boolean(filters.from || filters.to || filters.query);
  const result = filterError ? null : await client.rpc("get_catalog_sales_history", {
    p_from: filters.from || null,
    p_to: filters.to || null,
    p_query: filters.query,
    p_page: currentPage,
    p_page_size: salesPageSize,
  }).single();
  const history = result?.data;
  const pages = Math.max(1, Math.ceil((history?.matching_count ?? 0) / salesPageSize));
  const missingMigration = result?.error?.code === "PGRST202" || result?.error?.code === "42P01";

  return (
    <>
      <div className={styles.pageHeader}>
        <h1>Ventas</h1>
        <Link className={styles.primary} href={newSaleHref()}><Plus size={18} aria-hidden="true" /> Nueva venta</Link>
      </div>
      {params.guardado === "1" && <p className={styles.saved} role="status"><CircleCheck size={17} aria-hidden="true" /> Venta registrada. Stock actualizado.</p>}
      {!missingMigration && (
        <form key={JSON.stringify(filters)} className={`${styles.form} ${styles.salesFilters}`} action="/admin" method="get" aria-label="Filtros de ventas">
          <input type="hidden" name="ventas" value="1" />
          <label>Producto o código
            <input type="search" name="buscar" defaultValue={filters.query} maxLength={saleSearchMaxLength} />
          </label>
          <label>Desde<input type="date" name="desde" defaultValue={filters.from} /></label>
          <label>Hasta<input type="date" name="hasta" defaultValue={filters.to} /></label>
          <div className={styles.salesFilterActions}>
            <button className={styles.secondary} type="submit"><Search size={16} aria-hidden="true" /> Filtrar</button>
            {filtered && <Link href={salesHref} className={styles.backLink}>Limpiar filtros</Link>}
          </div>
          {filterError && <p className={styles.error} role="alert">{filterError}</p>}
        </form>
      )}
      {result?.error && (
        <p className={styles.error} role="alert">{missingMigration ? "Aplica la migración de gestión de ventas en Supabase para activar el historial." : "No se pudo cargar el historial de ventas."}</p>
      )}
      {history && (
        <>
          <Stats label="Resumen de ventas" layout="sales" items={[
            { label: "Ventas registradas", value: history.confirmed_count, icon: ReceiptText, tone: "teal" },
            { label: "Unidades vendidas", value: history.units_sold, icon: Package, tone: "blue" },
            { label: "Total vendido (S/)", value: formatTotalCents(history.total_cents), icon: Wallet, tone: "green" },
          ]} />
          <section className={styles.inventory} aria-labelledby="sales-history-title">
            <div className={styles.inventoryHeading}>
              <div><h2 id="sales-history-title">Historial de ventas</h2><p className={styles.muted}>{history.matching_count} {history.matching_count === 1 ? "resultado" : "resultados"}</p></div>
              <span className={styles.muted}>Hora de Lima</span>
            </div>
            {history.sales.length > 0 ? (
              <table className={`${styles.table} ${styles.salesTable}`} aria-labelledby="sales-history-title">
                <thead><tr><th scope="col">Fecha</th><th scope="col">Código</th><th scope="col">Producto</th><th scope="col">Cantidad</th><th scope="col">Precio unitario final</th><th scope="col">Total</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
                <tbody>
                  {history.sales.map((sale) => (
                    <tr key={sale.request_id}>
                      <td><span className={styles.mobileSaleLabel} aria-hidden="true">Fecha</span><time dateTime={sale.created_at}>{saleDate.format(new Date(sale.created_at))}</time></td>
                      <td><span className={styles.mobileSaleLabel} aria-hidden="true">Código</span>{sale.product_code ?? "Sin código"}</td>
                      <th scope="row" className={styles.saleName}>{sale.product_name}</th>
                      <td><span className={styles.mobileSaleLabel} aria-hidden="true">Cantidad</span>{sale.quantity}</td>
                      <td><span className={styles.mobileSaleLabel} aria-hidden="true">Precio unitario final</span>{formatPrice(sale.unit_price_cents / 100)}</td>
                      <td><span className={styles.mobileSaleLabel} aria-hidden="true">Total</span><strong>{formatPrice(sale.total_cents / 100)}</strong></td>
                      <td>
                        <span className={styles.status} data-status={sale.status}>{sale.status === "voided" ? "Anulada" : "Confirmada"}</span>
                        {sale.voided_at && (
                          <details className={styles.voidDetails}>
                            <summary>Detalle de anulación</summary>
                            <time dateTime={sale.voided_at}>{saleDate.format(new Date(sale.voided_at))}</time>
                            <p>{sale.void_reason}</p>
                          </details>
                        )}
                      </td>
                      <td className={styles.saleActionColumn}><VoidSale sale={sale} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className={styles.empty}>
                <ReceiptText size={30} aria-hidden="true" />
                <h3>{currentPage > 1 ? "No hay ventas en esta página" : filtered ? "No hay ventas con estos filtros" : "Aún no hay ventas"}</h3>
                {currentPage > 1 && <Link className={styles.secondary} href={salesPageHref(filters, 1)}>Volver a la primera página</Link>}
              </div>
            )}
            {pages > 1 && currentPage <= pages && (
              <nav className={styles.salesPagination} aria-label="Páginas de ventas">
                <span className={styles.muted}>Página {currentPage} de {pages}</span>
                {currentPage > 1 && <Link className={styles.iconButton} aria-label="Página anterior" title="Página anterior" href={salesPageHref(filters, currentPage - 1)}><ChevronLeft size={17} aria-hidden="true" /></Link>}
                {currentPage < pages && <Link className={styles.iconButton} aria-label="Página siguiente" title="Página siguiente" href={salesPageHref(filters, currentPage + 1)}><ChevronRight size={17} aria-hidden="true" /></Link>}
              </nav>
            )}
          </section>
        </>
      )}
    </>
  );
}
