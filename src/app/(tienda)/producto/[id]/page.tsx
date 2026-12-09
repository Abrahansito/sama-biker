import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductGallery } from "@/components/product-gallery";
import { ProductAvailability, ProductPrice } from "@/components/product-pricing";
import { ProductInquiry } from "@/components/product-whatsapp";
import { getPublishedProduct, listPublishedProducts } from "@/lib/catalog-repository";
import { siteUrl } from "@/lib/site-url";
import { productPath, storeBrand } from "@/lib/store";

export async function generateStaticParams() {
  const products = await listPublishedProducts();
  return products.length ? products.map(({ id }) => ({ id })) : [{ id: "__empty_catalog__" }];
}

export async function generateMetadata({ params }: PageProps<"/producto/[id]">): Promise<Metadata> {
  const { id } = await params;
  const product = await getPublishedProduct(id);
  if (!product) notFound();

  const title = product.name;
  const description = product.description ?? `Consulta disponibilidad de ${product.name} con ${storeBrand.name}.`;

  return {
    title,
    description,
    ...(siteUrl && { alternates: { canonical: productPath(id) } }),
    openGraph: {
      title: `${title} | ${storeBrand.wordmark}`,
      description,
      ...(siteUrl && { url: productPath(id) }),
      images: [{ url: encodeURI(product.images[0]), alt: title }],
    },
  };
}

function ProductBreadcrumb({ category }: { category?: string }) {
  return (
    <nav aria-label="Ruta del producto" className="breadcrumb">
      <Link href="/catalogo">Catálogo</Link>
      {category && <><span aria-hidden="true">/</span><span>{category}</span></>}
    </nav>
  );
}

function ProductLoading() {
  return (
    <>
      <ProductBreadcrumb />
      <div className="detail-grid">
        <div className="detail-image" aria-hidden="true" />
        <p className="muted" role="status">Cargando producto…</p>
      </div>
    </>
  );
}

async function ProductDetails({ params }: Pick<PageProps<"/producto/[id]">, "params">) {
  const { id } = await params;
  const product = await getPublishedProduct(id);
  if (!product) notFound();

  return (
    <>
      <ProductBreadcrumb category={product.category} />
      <div className="detail-grid">
        <ProductGallery key={product.id} product={product} />
        <section className="detail-copy" aria-labelledby="product-title">
          <p className="eyebrow">{product.category}</p>
          <h1 id="product-title">{product.name}</h1>
          <div className="detail-sale">
            <ProductPrice product={product} />
            <ProductAvailability stock={product.stock} />
          </div>
          <ProductInquiry key={product.id} product={product} origin={siteUrl} />
          {product.description && <div className="detail-description"><h2>Descripción</h2><p>{product.description}</p></div>}
          {product.features?.length ? (
            <div className="detail-features">
              <h2>Especificaciones</h2>
              <ul>{product.features.map((feature) => <li key={feature}><CheckCircle2 size={17} aria-hidden="true" />{feature}</li>)}</ul>
            </div>
          ) : null}
        </section>
      </div>
    </>
  );
}

export default function ProductPage({ params }: PageProps<"/producto/[id]">) {
  return (
    <div className="shell inner-page detail-page">
      <Suspense fallback={<ProductLoading />}>
        <ProductDetails params={params} />
      </Suspense>
    </div>
  );
}
