import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalog } from "@/components/catalog";
import { catalogGroup, groupForProduct } from "@/lib/catalog-groups";
import { listPublishedProducts } from "@/lib/catalog-repository";
import { siteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Catálogo",
  description: "Encuentra repuestos y accesorios para moto en el catálogo de Sama Bikers.",
};

async function CatalogResults({ searchParams }: Pick<PageProps<"/catalogo">, "searchParams">) {
  const [products, params] = await Promise.all([listPublishedProducts(), searchParams]);
  const group = catalogGroup(params.grupo);
  const visible = group ? products.filter((product) => groupForProduct(product) === group.id) : products;
  return <Catalog key={group?.id ?? "all"} products={visible} origin={siteUrl} groupLabel={group?.label} />;
}

export default function CatalogPage({ searchParams }: PageProps<"/catalogo">) {
  return (
    <div className="shell inner-page">
      <header className="section-heading page-heading">
        <h1 className="display">Catálogo <span className="accent">completo</span></h1>
        <p>Repuestos y accesorios para tu moto.</p>
      </header>
      <Suspense fallback={<p className="catalog-loading" role="status">Cargando productos…</p>}>
        <CatalogResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
