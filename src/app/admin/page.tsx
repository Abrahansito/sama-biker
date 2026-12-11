import type { Metadata } from "next";
import { ArrowLeft, CircleCheck, ExternalLink, EyeOff, LogOut, Package, Plus, ReceiptText, Star, Store, Tag, Tags } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { salesHref } from "@/lib/admin-sales";
import { catalogImageUrl } from "@/lib/catalog-repository";
import { productPath, storeBrand } from "@/lib/store";
import { getCatalogAccess } from "@/lib/supabase/auth";
import type { CatalogRow } from "@/lib/supabase/database";
import { signOut } from "./actions";
import { CategoryForm, LoginForm, ProductForm } from "./forms";
import { Inventory } from "./inventory";
import { Sales } from "./sales";
import { SessionTimeout } from "./session-timeout";
import { Stats } from "./stats";
import styles from "./admin.module.css";

export const metadata: Metadata = { title: "Administración", robots: { index: false, follow: false } };

function Brand({ guest = false }: { guest?: boolean }) {
  return (
    <Link href="/admin" className={styles.brand}>
      <Image src={storeBrand.logo} alt="" width={guest ? 100 : 52} height={guest ? 58 : 30} />
      <span><strong>{storeBrand.wordmark}</strong>{!guest && <small>Administración</small>}</span>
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
    <div className={`${styles.admin} ${styles.guest}`}>
      <header className={styles.guestHeader}>
        <Brand guest />
        <Link className={styles.storeLink} href="/"><ArrowLeft size={17} aria-hidden="true" /> Volver a la tienda</Link>
      </header>
      <main className={styles.guestBody}><section className={styles.signIn} aria-labelledby="signin-title">{children}</section></main>
    </div>
  );
}

function Dashboard({ email, session, children, section = "products" }: {
  email?: string;
  session: { expiresAt: number; checkedAt: number };
  children: ReactNode;
  section?: "products" | "categories" | "sales";
}) {
  const initials = email?.split("@")[0].slice(0, 2).toUpperCase() || "SB";
  const sections = [
    { id: "products", label: "Productos", breadcrumb: "Catálogo", icon: Package, href: "/admin" },
    { id: "categories", label: "Categorías", breadcrumb: "Categorías", icon: Tags, href: "/admin?categorias=1" },
    { id: "sales", label: "Ventas", breadcrumb: "Ventas", icon: ReceiptText, href: salesHref },
  ];
  const current = sections.find(({ id }) => id === section) ?? sections[0];
  const BreadcrumbIcon = current.icon;
  return (
    <SessionTimeout remainingMs={session.expiresAt - session.checkedAt}>
      <div className={`${styles.admin} ${styles.shell}`} data-admin-shell>
        <aside className={styles.sidebar}>
          <Brand />
          <nav aria-label="Administración" className={styles.sidebarNav}>
            <p className={styles.navLabel}>Gestión</p>
            {sections.map(({ id, icon: Icon, label, href }) => (
              <Link key={id} className={section === id ? styles.activeNav : undefined} href={href} aria-current={section === id ? "page" : undefined}>
                <Icon size={19} aria-hidden="true" /> {label}
              </Link>
            ))}
            <Link className={styles.storeNav} href="/" target="_blank" rel="noopener noreferrer"><Store size={19} aria-hidden="true" /> Ver tienda <ExternalLink size={14} aria-hidden="true" /></Link>
          </nav>
        </aside>
        <div className={styles.dashboard}>
          <header className={styles.topbar}>
            <div className={styles.breadcrumb}>
              <BreadcrumbIcon size={16} aria-hidden="true" /> {current.breadcrumb}
            </div>
            <div className={styles.account}>
              <div className={styles.avatar} aria-hidden="true">{initials}</div>
              <div className={styles.accountDetails}><strong>Administrador</strong>{email && <span>{email}</span>}</div>
              <SignOutButton />
            </div>
          </header>
          <main id="contenido-admin" className={styles.content}>{children}</main>
        </div>
      </div>
    </SessionTimeout>
  );
}

function Categories({ names, missingMigration }: { names?: string[]; missingMigration: boolean }) {
  return (
    <div className={styles.editor}>
      <div className={styles.pageHeader}><h1>Categorías</h1></div>
      {names ? (
        <>
          <section className={styles.editorBody} aria-labelledby="new-category-title">
            <h2 id="new-category-title">Nueva categoría</h2>
            <CategoryForm />
          </section>
          <section className={`${styles.inventory} ${styles.categoryList}`} aria-labelledby="category-list-title">
            <div className={styles.inventoryHeading}>
              <h2 id="category-list-title">Categorías registradas</h2>
              <span className={styles.muted}>{names.length}</span>
            </div>
            {names.length ? (
              <ul>{names.map((name) => <li key={name}><Tag size={16} aria-hidden="true" /> {name}</li>)}</ul>
            ) : <p className={styles.categoryEmpty}>Aún no hay categorías.</p>}
          </section>
        </>
      ) : (
        <p className={styles.error} role="alert">
          {missingMigration ? "Aplica la migración de categorías en Supabase para activar esta sección." : "No se pudieron cargar las categorías."}
        </p>
      )}
    </div>
  );
}

function CatalogStats({ products, salesCount }: { products: CatalogRow[]; salesCount: number | null }) {
  const published = products.filter((product) => product.published);
  const stats = [
    { label: "Total de productos", value: products.length, icon: Package, tone: "red" },
    { label: "Publicados", value: published.length, icon: CircleCheck, tone: "green" },
    { label: "Ocultos", value: products.length - published.length, icon: EyeOff, tone: "blue" },
    { label: "Destacados", value: published.filter((product) => product.featured).length, icon: Star, tone: "amber" },
    { label: "Ventas registradas", value: salesCount ?? "—", icon: ReceiptText, tone: "teal", href: salesHref },
  ];

  return <Stats label="Resumen del catálogo" items={stats} layout="catalog" />;
}

async function AdminContent({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const access = await getCatalogAccess();
  if (access.status !== "admin") {
    const expired = access.status === "signed-out" && (await searchParams).sesion === "vencida";
    return (
      <Guest>
        <h1 id="signin-title">Administración</h1>
        {access.status === "unconfigured" && <p>Supabase aún no está conectado.</p>}
        {access.status === "session-unconfigured" && <p>Falta configurar la clave de sesión del panel.</p>}
        {expired && <p role="status">Tu sesión se cerró por inactividad. Vuelve a iniciar sesión.</p>}
        {access.status === "signed-out" && <LoginForm />}
        {access.status === "forbidden" && <><p>Esta cuenta no tiene acceso al catálogo.</p><SignOutButton /></>}
        {access.status === "unavailable" && <><p>No se pudieron comprobar los permisos.</p><SignOutButton /></>}
      </Guest>
    );
  }

  const params = await searchParams;
  const { categorias, editar, guardado, nuevo, ventas } = params;
  if (ventas === "1") return (
    <Dashboard email={access.email} session={access} section="sales">
      <Sales client={access.client} params={params} />
    </Dashboard>
  );

  const showingCategories = categorias === "1";
  const editing = Boolean(editar) || nuevo === "1";
  const [categoryResult, productResult, salesCount] = await Promise.all([
    showingCategories || editing ? access.client.from("catalog_categories").select("name") : null,
    showingCategories ? null : access.client.from("catalog_products").select("*,internal:catalog_product_internal(code,purchase_price_cents)").order("sort_order").order("id"),
    showingCategories || editing ? null : access.client.from("catalog_sales").select("request_id", { count: "exact", head: true }).eq("status", "confirmed"),
  ]);
  const categories = categoryResult?.data?.map(({ name }) => name).sort((a, b) => a.localeCompare(b, "es"));
  const missingMigration = categoryResult?.error?.code === "PGRST205" || categoryResult?.error?.code === "42P01";
  if (showingCategories) return <Dashboard email={access.email} session={access} section="categories"><Categories names={categories} missingMigration={missingMigration} /></Dashboard>;

  if (!productResult) return null;
  const { data, error } = productResult;
  if (error) return (
    <Dashboard email={access.email} session={access}>
      <div className={styles.pageHeader}><h1>Productos</h1></div>
      <p className={styles.error} role="alert">{error.code === "PGRST200" ? "Aplica la migración de datos internos de productos en Supabase." : "No se pudo cargar el catálogo."}</p>
    </Dashboard>
  );

  const product = data.find(({ id }) => id === editar);

  return (
    <Dashboard email={access.email} session={access}>
      {editing ? (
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
          {editar && !product ? <p className={styles.error} role="alert">No se encontró el producto.</p> : categoryResult?.error && !missingMigration ? (
            <p className={styles.error} role="alert">No se pudieron cargar las categorías.</p>
          ) : (
            <div className={styles.editorBody}>
              {categories?.length === 0 && (
                <Link className={styles.secondary} href="/admin?categorias=1"><Plus size={16} aria-hidden="true" /> Crear categoría</Link>
              )}
              <ProductForm key={product ? `${product.id}:${product.stock_quantity}:${product.images.join("|")}:${guardado}` : "new"} product={product}
                categories={categories ?? [...new Set(data.map(({ category }) => category))].sort((a, b) => a.localeCompare(b, "es"))}
                allowCustomCategory={missingMigration} imageUrls={product?.images.map(catalogImageUrl) ?? []} />
            </div>
          )}
        </section>
      ) : (
        <>
          <div className={styles.pageHeader}>
            <div><h1>Productos</h1><p className={styles.muted}>Catálogo de {storeBrand.name}</p></div>
            <Link className={styles.primary} href="/admin?nuevo=1"><Plus size={18} aria-hidden="true" /> Nuevo producto</Link>
          </div>
          <CatalogStats products={data} salesCount={salesCount?.count ?? null} />
          <Inventory products={data.map(({ id, name, category, price_cents, published, images, internal, stock_quantity }) =>
            ({ id, name, category, price_cents, published, stock_quantity, code: internal?.code ?? null, cover: catalogImageUrl(images[0]) }),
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
