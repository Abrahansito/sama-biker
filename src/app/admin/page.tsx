import type { Metadata } from "next";
import { ArrowLeft, CircleCheck, ExternalLink, EyeOff, LogOut, Package, Plus, Star, Store } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { catalogImageUrl } from "@/lib/catalog-repository";
import { productPath } from "@/lib/store";
import { getCatalogAccess } from "@/lib/supabase/auth";
import type { CatalogRow } from "@/lib/supabase/database";
import { signOut } from "./actions";
import { LoginForm, ProductForm } from "./forms";
import { Inventory } from "./inventory";
import styles from "./admin.module.css";

export const metadata: Metadata = { title: "Administración", robots: { index: false, follow: false } };

function Brand() {
  return (
    <Link href="/admin" className={styles.brand}>
      <Image src="/imagen/Bikerr.png" alt="" width={52} height={30} />
      <span><strong>SAMA BIKERS</strong><small>Administración</small></span>
    </Link>
  );
}

function SignOutButton() {
  return (
    <form action={signOut}>
      <button className={styles.iconButton} type="submit" title="Cerrar sesión" aria-label="Cerrar sesión"><LogOut size={18} aria-hidden="true" /></button>
    </form>
  );
}

function Guest({ children }: { children: ReactNode }) {
  return (
    <main className={styles.admin}>
      <header className={styles.guestHeader}>
        <Brand />
        <Link className={styles.storeLink} href="/"><ArrowLeft size={17} aria-hidden="true" /> Volver a la tienda</Link>
      </header>
      <div className={styles.guestBody}><section className={styles.signIn} aria-labelledby="signin-title">{children}</section></div>
    </main>
  );
}

function Dashboard({ email, children }: { email?: string; children: ReactNode }) {
  const initials = email?.split("@")[0].slice(0, 2).toUpperCase() || "SB";
  return (
    <div className={`${styles.admin} ${styles.shell}`} data-admin-shell>
      <aside className={styles.sidebar}>
        <Brand />
        <nav aria-label="Administración del catálogo" className={styles.sidebarNav}>
          <p className={styles.navLabel}>Gestión</p>
          <Link className={styles.activeNav} href="/admin" aria-current="page"><Package size={19} aria-hidden="true" /> Productos</Link>
          <Link className={styles.storeNav} href="/" target="_blank" rel="noopener noreferrer"><Store size={19} aria-hidden="true" /> Ver tienda <ExternalLink size={14} aria-hidden="true" /></Link>
        </nav>
      </aside>
      <div className={styles.dashboard}>
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}><Package size={16} aria-hidden="true" /> Catálogo</div>
          <div className={styles.account}>
            <div className={styles.avatar} aria-hidden="true">{initials}</div>
            <div className={styles.accountDetails}><strong>Administrador</strong>{email && <span>{email}</span>}</div>
            <SignOutButton />
          </div>
        </header>
        <main id="contenido-admin" className={styles.content}>{children}</main>
      </div>
    </div>
  );
}

function CatalogStats({ products }: { products: CatalogRow[] }) {
  const published = products.filter((product) => product.published);
  const stats = [
    { label: "Total de productos", count: products.length, icon: Package, tone: "red" },
    { label: "Publicados", count: published.length, icon: CircleCheck, tone: "green" },
    { label: "Ocultos", count: products.length - published.length, icon: EyeOff, tone: "blue" },
    { label: "Destacados", count: published.filter((product) => product.featured).length, icon: Star, tone: "amber" },
  ];

  return (
    <dl aria-label="Resumen del catálogo" className={styles.stats}>
      {stats.map(({ label, count, icon: Icon, tone }) => (
        <div key={label} className={styles.stat} data-tone={tone}>
          <div className={styles.statValue}><dt>{label}</dt><dd>{count}</dd></div>
          <span className={styles.statIcon}><Icon size={20} aria-hidden="true" /></span>
        </div>
      ))}
    </dl>
  );
}

async function AdminContent({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const access = await getCatalogAccess();
  if (access.status !== "admin") {
    return (
      <Guest>
        <h1 id="signin-title">Administración</h1>
        {access.status === "unconfigured" && <p>Supabase aún no está conectado.</p>}
        {access.status === "signed-out" && <LoginForm />}
        {access.status === "forbidden" && <><p>Esta cuenta no tiene acceso al catálogo.</p><SignOutButton /></>}
        {access.status === "unavailable" && <><p>No se pudieron comprobar los permisos.</p><SignOutButton /></>}
      </Guest>
    );
  }

  const { editar, guardado, nuevo } = await searchParams;
  const { data, error } = await access.client.from("catalog_products").select("*").order("sort_order").order("id");
  if (error) return <Dashboard email={access.email}><h1>Productos</h1><p role="alert">No se pudo cargar el catálogo.</p></Dashboard>;

  const product = data.find(({ id }) => id === editar);
  const categories = [...new Set(data.map(({ category }) => category))].sort((a, b) => a.localeCompare(b, "es"));

  return (
    <Dashboard email={access.email}>
      {editar || nuevo === "1" ? (
        <section className={styles.editor} id="editor-producto" aria-labelledby="product-editor-title">
          <Link className={styles.backLink} href="/admin"><ArrowLeft size={16} aria-hidden="true" /> Volver a productos</Link>
          <div className={styles.pageHeader}>
            <h1 id="product-editor-title">{editar ? "Editar producto" : "Nuevo producto"}</h1>
            {product?.published && (
              <Link className={styles.secondary} href={productPath(product.id)} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={16} aria-hidden="true" /> Ver ficha pública
              </Link>
            )}
          </div>
          {guardado === "1" && product && <p className={styles.saved} role="status"><CircleCheck size={17} aria-hidden="true" /> Producto guardado.</p>}
          {editar && !product ? <p className={styles.error} role="alert">No se encontró el producto.</p> : (
            <div className={styles.editorBody}>
              <ProductForm key={product ? `${product.id}:${product.images[0]}` : "new"} product={product} categories={categories}
                cover={product && catalogImageUrl(product.images[0])} />
            </div>
          )}
        </section>
      ) : (
        <>
          <div className={styles.pageHeader}>
            <div><h1>Productos</h1><p className={styles.muted}>Catálogo de Sama Bikers</p></div>
            <Link className={styles.primary} href="/admin?nuevo=1"><Plus size={18} aria-hidden="true" /> Nuevo producto</Link>
          </div>
          <CatalogStats products={data} />
          <Inventory products={data.map(({ id, name, category, price_cents, published, images }) =>
            ({ id, name, category, price_cents, published, cover: catalogImageUrl(images[0]) }),
          )} />
        </>
      )}
    </Dashboard>
  );
}

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<Guest><h1 id="signin-title">Administración</h1><p role="status">Cargando…</p></Guest>}>
      <AdminContent searchParams={searchParams} />
    </Suspense>
  );
}
