"use client";

import { ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { generalQuoteUrl } from "@/lib/store";
import styles from "./home.module.css";

export function HomeHero({ hasFeatured }: { hasFeatured: boolean }) {
  const title = useRef<HTMLHeadingElement>(null);
  const [entrance, setEntrance] = useState<"waiting" | "playing" | "static">("waiting");

  function startEntrance() {
    // Do not hide content again if the fallback has already shown it.
    const canAnimate = title.current && getComputedStyle(title.current).visibility === "hidden";
    setEntrance((current) => current === "waiting" ? (canAnimate ? "playing" : "static") : current);
  }

  return (
    <section className={styles.hero} aria-labelledby="hero-title" data-entrance={entrance}>
      <div className={`shell ${styles.heroLayout}`}>
        <div className={styles.heroHeading}>
          <p className={styles.kicker}><span className={styles.checkers} aria-hidden="true" />Repuestos y accesorios para moto</p>
          <h1 id="hero-title" ref={title} className={`display ${styles.heroTitle}`} aria-label="SAMA BIKERS">
            <span className={styles.word}><span>SAMA</span></span>{" "}
            <span className={`${styles.word} ${styles.redWord}`}><span>BIKERS</span></span>
          </h1>
        </div>
        <div className={styles.heroVisual} aria-hidden="true">
          <picture className={styles.heroPicture}>
            <source media="(max-width: 760px) and (orientation: portrait), (max-width: 760px) and (height > 700px)"
              srcSet="/imagen/portada-sama-movil.webp" width={820} height={584} />
            <Image src="/imagen/portada-sama.webp" alt="" width={1536} height={1024}
              className={styles.heroPhoto} loading="eager" fetchPriority="high" unoptimized
              onLoad={startEntrance} onError={() => setEntrance("static")} />
          </picture>
          <span className={styles.track} />
          <span className={styles.sweep} />
        </div>
        <div className={styles.heroPitch}>
          <p>Iluminación LED, seguridad y accesorios para tu próxima rodada.</p>
          <div className={styles.heroActions}>
            <Link href="/catalogo" className="button button--red">Ver catálogo</Link>
            <a className="button button--outline" href={generalQuoteUrl} target="_blank" rel="noopener noreferrer"
              aria-label="Cotizar por WhatsApp">
              <WhatsAppIcon size={19} /> Cotizar repuesto
            </a>
          </div>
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
