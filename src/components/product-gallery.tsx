"use client";

import Image from "next/image";
import { useState } from "react";
import type { Product } from "@/data/products";

export function ProductGallery({ product }: { product: Product }) {
  const [selected, setSelected] = useState(0);

  return (
    <div>
      <div className="detail-image">
        {product.badge && <span className="badge">{product.badge}</span>}
        <Image src={product.images[selected]} alt={product.name} fill sizes="(max-width: 760px) 100vw, 50vw" priority />
      </div>
      {product.images.length > 1 && (
        <div className="gallery-thumbnails" aria-label="Fotos del producto">
          {product.images.map((image, index) => (
            <button type="button" key={image} aria-label={`Ver foto ${index + 1}`} aria-pressed={selected === index} onClick={() => setSelected(index)}>
              <Image src={image} alt="" fill sizes="64px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
