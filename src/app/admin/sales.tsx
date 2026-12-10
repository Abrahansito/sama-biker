import type { SupabaseClient } from "@supabase/supabase-js";
import { ArrowLeft, ChevronLeft, ChevronRight, CircleCheck, Plus, ReceiptText } from "lucide-react";
import Link from "next/link";
import { formatPrice } from "@/lib/store";
import type { Database } from "@/lib/supabase/database";
import { SaleForm } from "./sale-form";
import styles from "./admin.module.css";

const salesHref = "/admin?ventas=1";
const pageSize = 25;
const saleDate = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short", timeZone: "America/Lima" });

export async function Sales({ client, creating, saved, page }: {
  client: SupabaseClient<Database>;
  creating: boolean;
  saved: boolean;
  page: string | string[] | undefined;
}) {
  if (creating) {
    const { data, error } = await client.from("catalog_products")
      .select("id,name,price_cents,stock_quantity,internal:catalog_product_internal(code,purchase_price_cents)").order("name").order("id");

    return (
      <section className={styles.editor} aria-labelledby="new-sale-title">
        <Link className={styles.backLink} href={salesHref}><ArrowLeft size={16} aria-hidden="true" /> Volver a ventas</Link>
        <div className={styles.pageHeader}><h1 id="new-sale-title">Nueva venta</h1></div>
        {error ? (
          <p className={styles.error} role="alert">{error.code === "PGRST200" ? "Aplica la migración de datos internos de productos en Supabase." : "No se pudieron cargar los productos."}</p>
        ) : (
          <div className={styles.editorBody}><SaleForm products={data} /></div>
        )}
      </section>
    );
  }

  const currentPage = typeof page === "string" && /^[1-9]\d{0,4}$/.test(page) ? Number(page) : 1;
  const first = (currentPage - 1) * pageSize;
  const { data, count, error } = await client.from("catalog_sales")
    .select("request_id,created_at,product_code,product_name,quantity,unit_price_cents,total_cents", { count: "exact" })
    .order("created_at", { ascending: false }).order("request_id", { ascending: false }).range(first, first + pageSize - 1);
  const pages = Math.max(1, Math.ceil((count ?? 0) / pageSize));
  const missingMigration = error?.code === "PGRST205" || error?.code === "42P01";

  return (
    <>
      <div className={styles.pageHeader}>
        <h1>Ventas</h1>
        {!missingMigration && <Link className={styles.primary} href={`${salesHref}&nuevo=1`}><Plus size={18} aria-hidden="true" /> Nueva venta</Link>}
      </div>
      {saved && <p className={styles.saved} role="status"><CircleCheck size={17} aria-hidden="true" /> Venta registrada. Stock actualizado.</p>}
      {error ? (
        <p className={styles.error} role="alert">{missingMigration ? "Aplica la migración de ventas en Supabase para activar el historial." : "No se pudo cargar el historial de ventas."}</p>
      ) : (
        <section className={styles.inventory} aria-labelledby="sales-history-title">
          <div className={styles.inventoryHeading}>
            <div><h2 id="sales-history-title">Historial de ventas</h2><p className={styles.muted}>{count} {count === 1 ? "venta registrada" : "ventas registradas"}</p></div>
          </div>
          {data.length > 0 ? (
            <table className={`${styles.table} ${styles.salesTable}`} aria-labelledby="sales-history-title">
              <thead><tr><th scope="col">Fecha</th><th scope="col">Código</th><th scope="col">Producto</th><th scope="col">Cantidad</th><th scope="col">Precio unitario final</th><th scope="col">Total</th></tr></thead>
              <tbody>
                {data.map((sale) => (
                  <tr key={sale.request_id}>
                    <td><span className={styles.mobileSaleLabel}>Fecha</span><time dateTime={sale.created_at}>{saleDate.format(new Date(sale.created_at))}</time></td>
                    <td><span className={styles.mobileSaleLabel}>Código</span>{sale.product_code ?? "—"}</td>
                    <th scope="row" className={styles.saleName}>{sale.product_name}</th>
                    <td><span className={styles.mobileSaleLabel}>Cantidad</span>{sale.quantity}</td>
                    <td><span className={styles.mobileSaleLabel}>Precio unitario final</span>{formatPrice(sale.unit_price_cents / 100)}</td>
                    <td><span className={styles.mobileSaleLabel}>Total</span><strong>{formatPrice(sale.total_cents / 100)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className={styles.empty}>
              <ReceiptText size={30} aria-hidden="true" />
              <h3>{currentPage === 1 ? "Aún no hay ventas" : "No hay ventas en esta página"}</h3>
              {currentPage > 1 && <Link className={styles.secondary} href={salesHref}>Volver a la primera página</Link>}
            </div>
          )}
          {pages > 1 && currentPage <= pages && (
            <nav className={styles.salesPagination} aria-label="Páginas de ventas">
              <span className={styles.muted}>Página {currentPage} de {pages}</span>
              {currentPage > 1 && <Link className={styles.iconButton} aria-label="Página anterior" title="Página anterior" href={`${salesHref}&pagina=${currentPage - 1}`}><ChevronLeft size={17} aria-hidden="true" /></Link>}
              {currentPage < pages && <Link className={styles.iconButton} aria-label="Página siguiente" title="Página siguiente" href={`${salesHref}&pagina=${currentPage + 1}`}><ChevronRight size={17} aria-hidden="true" /></Link>}
            </nav>
          )}
        </section>
      )}
    </>
  );
}
