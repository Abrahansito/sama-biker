"use client";

import { RotateCcw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { whatsappLink } from "@/lib/store";
import styles from "./home.module.css";

const quoteUrl = whatsappLink("Hola, SAMA BIKERS. Quisiera cotizar un repuesto para mi moto.");

export function HomeHero({ hasFeatured }: { hasFeatured: boolean }) {
  const [entrance, setEntrance] = useState(0);

  function replayEntrance() {
    window.scrollTo({ top: 0, behavior: "instant" });
    setEntrance((current) => current + 1);
  }

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`shell ${styles.heroLayout}`}>
        <div className={styles.heroHeading} key={`heading-${entrance}`}>
          <p className={styles.kicker}><span className={styles.checkers} aria-hidden="true" />Repuestos y accesorios para moto</p>
          <h1 id="hero-title" className={styles.heroTitle}>
            <span className={styles.word}><span>SAMA</span></span>{" "}
            <span className={`${styles.word} ${styles.redWord}`}><span>BIKERS</span></span>
          </h1>
        </div>
        <div className={styles.heroVisual} aria-hidden="true" key={`art-${entrance}`}>
          <picture className={styles.heroPicture}>
            <source media="(max-width: 760px)" srcSet="/imagen/portada-sama-movil.webp" />
            <Image src="/imagen/portada-sama.webp" alt="" width={1536} height={1024}
              className={styles.heroPhoto} loading="eager" fetchPriority="high" unoptimized />
          </picture>
          <span className={styles.track} />
          <span className={styles.sweep} />
        </div>
        <div className={styles.heroPitch} key={`pitch-${entrance}`}>
          <p>Iluminación LED, seguridad y accesorios para tu próxima rodada.</p>
          <div className={styles.heroActions}>
            <Link href="/catalogo" className="button button--red">Ver catálogo</Link>
            <a className="button button--outline" href={quoteUrl} target="_blank" rel="noopener noreferrer"
              aria-label="Cotizar por WhatsApp">
              <WhatsAppIcon size={19} /> Cotizar repuesto
            </a>
          </div>
        </div>
        <div className={styles.heroTools}>
          {hasFeatured && <a className={styles.scrollLink} href="#destacados" aria-label="Ver productos destacados">Ver destacados</a>}
          <button className={styles.replay} type="button" onClick={replayEntrance}
            aria-label="Repetir entrada" title="Repetir entrada">
            <RotateCcw size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
