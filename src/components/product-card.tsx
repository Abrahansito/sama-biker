import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/products";
import { productPath } from "@/lib/store";
import { ProductAvailability, ProductPrice } from "./product-pricing";
import { ProductWhatsApp } from "./product-whatsapp";

export function ProductCard({ product, origin }: { product: Product; origin?: string }) {
  return (
    <article className="product-card">
      <Link href={productPath(product.id)} className="product-card-link">
        <div className="product-card-image">
          {product.badge === "NUEVO" && <span className="badge">{product.badge}</span>}
          <Image src={product.images[0]} alt="" fill sizes="(max-width: 700px) 50vw, (max-width: 1100px) 32vw, 300px" />
        </div>
        <div className="product-card-info">
          <p className="product-category">{product.category}</p>
          <h3>{product.name}</h3>
        </div>
      </Link>
      <div className="product-card-bottom">
        <ProductPrice product={product} />
        <ProductWhatsApp product={product} origin={origin} compact />
        <ProductAvailability stock={product.stock} compact />
      </div>
    </article>
  );
}
