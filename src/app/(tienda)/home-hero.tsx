"use client";

import { ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { generalQuoteUrl, storeBrand } from "@/lib/store";
import styles from "./home.module.css";

export function HomeHero({ hasFeatured }: { hasFeatured: boolean }) {
  const title = useRef<HTMLHeadingElement>(null);
  const [entrance, setEntrance] = useState<"waiting" | "playing" | "static" | "missing">("waiting");

  function startEntrance() {
    // Do not hide content again if the fallback has already shown it.
    const canAnimate = title.current && getComputedStyle(title.current).visibility === "hidden";
    setEntrance((current) => {
      if (current === "missing") return "static";
      if (current !== "waiting") return current;
      return canAnimate ? "playing" : "static";
    });
  }

  return (
    <section className={styles.hero} aria-labelledby="hero-title" data-entrance={entrance}>
      <div className={`shell ${styles.heroLayout}`}>
        <div className={styles.heroHeading}>
          <p className={styles.kicker}><span className={styles.checkers} aria-hidden="true" />Repuestos y accesorios para moto</p>
          <h1 id="hero-title" ref={title} className={`display ${styles.heroTitle}`} aria-label={storeBrand.wordmark}>
            <span className={styles.word}><span>{storeBrand.words[0]}</span></span>{" "}
            <span className={`${styles.word} ${styles.redWord}`}><span>{storeBrand.words[1]}</span></span>
          </h1>
          <p className={styles.heroCopy}>Equipa tu moto y rueda con confianza en cada kilómetro.</p>
        </div>
        <div className={styles.heroVisual} aria-hidden="true">
          <div className={styles.heroPicture} data-hero-bike>
            <picture>
              <source media="(max-width: 760px) and (orientation: portrait), (max-width: 760px) and (height > 700px)"
                srcSet="/imagen/portada-sama-movil.webp" width={820} height={584} />
              <Image src="/imagen/portada-sama.webp" alt="" width={1536} height={1024}
                className={styles.heroPhoto} loading="eager" fetchPriority="high" unoptimized
                onLoad={startEntrance} onError={() => setEntrance("missing")} />
            </picture>
            {(entrance === "playing" || entrance === "static") && (
              <svg className={styles.headlightGlow} viewBox="0 0 1000 1000" preserveAspectRatio="none" focusable="false">
                <defs>
                  <filter id="hero-lamp-bloom" x="-75%" y="-170%" width="250%" height="440%" colorInterpolationFilters="sRGB">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="20 30" result="spill" />
                    <feComponentTransfer in="spill" result="strongSpill">
                      <feFuncA type="linear" slope="2.8" />
                    </feComponentTransfer>
                    <feGaussianBlur in="SourceGraphic" stdDeviation="5 8" result="halo" />
                    <feComponentTransfer in="halo" result="strongHalo">
                      <feFuncA type="linear" slope="1.6" />
                    </feComponentTransfer>
                    <feMerge>
                      <feMergeNode in="strongSpill" />
                      <feMergeNode in="strongHalo" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <g filter="url(#hero-lamp-bloom)" fill="none" stroke="#dbf7ff" strokeWidth="6" strokeLinecap="round">
                  <path className={styles.headlightsWide} d="M385 324 Q386 344 397 362 M460 350 C486 342 524 324 542 311 M538 326 L515 370" />
                  <path className={styles.headlightsMobile} d="M233 289 Q234 308 246 332 M330 319 C359 310 407 288 428 273 M420 298 L396 343" />
                </g>
              </svg>
            )}
          </div>
          <span className={styles.track} />
          <span className={styles.sweep} />
        </div>
        <div className={styles.heroActions}>
          <Link href="/catalogo" className="button button--red">Ver catálogo</Link>
          <a className="button button--outline" href={generalQuoteUrl} target="_blank" rel="noopener noreferrer"
            aria-label="Cotizar por WhatsApp">
            <WhatsAppIcon size={19} /> Cotizar repuesto
          </a>
        </div>
        {hasFeatured && (
          <a className={styles.scrollLink} href="#destacados" aria-label="Ver productos destacados" title="Ver destacados">
            <ChevronDown size={32} strokeWidth={2.6} aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}
