"use client";

import Image from "next/image";
import { useState } from "react";
import type { Product } from "@/data/products";

export function ProductGallery({ product }: { product: Product }) {
  const [selected, setSelected] = useState(0);
  const image = product.images[selected] ?? product.images[0];
  const multiple = product.images.length > 1;

  return (
    <div className="detail-gallery" data-multiple={multiple}>
      <div className="detail-image">
        {product.badge === "NUEVO" && <span className="badge">{product.badge}</span>}
        <Image src={image} alt={selected === 0 ? product.name : `${product.name}, foto ${selected + 1}`} fill
          sizes="(max-width: 760px) 100vw, (max-width: 1280px) 48vw, 530px" loading="eager" fetchPriority={selected === 0 ? "high" : "auto"} />
      </div>
      {multiple && (
        <div className="gallery-thumbnails" role="group" aria-label="Fotos del producto">
          {product.images.map((image, index) => (
            <button type="button" key={`${index}:${image}`} aria-label={index === 0 ? "Ver foto principal" : `Ver foto ${index + 1}`}
              aria-pressed={selected === index} onClick={() => setSelected(index)}>
              <Image src={image} alt="" width={56} height={56} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
