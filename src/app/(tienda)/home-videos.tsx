"use client";

import { ArrowUpRight, Clapperboard, Play, Square } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { RevealSection } from "@/components/reveal-section";
import { storeBrand, tiktokProfileUrl } from "@/lib/store";
import styles from "./home.module.css";

const clips = [
  { id: "7640327046219975957", title: "Cobertores para motos lineales y mototaxis", thumbnail: "/imagen/tiktok-cobertores.webp" },
  { id: "7669631573653835028", title: "Intermitentes", thumbnail: "/imagen/tiktok-intermitentes.webp" },
] as const;

type ClipId = (typeof clips)[number]["id"];

export function HomeVideos() {
  const [activeId, setActiveId] = useState<ClipId | null>(null);

  return (
    <RevealSection className={styles.videoSection} aria-labelledby="videos-title">
      <div className="shell">
        <div className={styles.sectionHeading} data-reveal-heading>
          <h2 id="videos-title" className={`display ${styles.sectionTitle}`}>{storeBrand.name} <span>en acción</span></h2>
        </div>
        <ul className={styles.videoGrid} data-reveal-list>
          {clips.map(({ id, title, thumbnail }) => {
            const active = activeId === id;
            const action = active ? "Detener" : "Reproducir";
            const Icon = active ? Square : Play;
            const mediaId = `clip-${id}`;

            return (
              <li key={id} className={styles.videoCard}>
                <div id={mediaId} className={styles.videoPoster}>
                  {active ? (
                    <iframe className={styles.videoPlayer} src={`https://www.tiktok.com/player/v1/${id}?autoplay=1`}
                      title={`Reproductor de TikTok: ${title}`} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
                  ) : (
                    <>
                      <Image className={styles.videoThumbnail} src={thumbnail} alt="" fill sizes="(max-width: 360px) 90vw, 320px" />
                      <span className={styles.videoSource}><Clapperboard size={15} aria-hidden="true" /> TikTok</span>
                    </>
                  )}
                </div>
                <div className={styles.videoBody}>
                  <h3>{title}</h3>
                  <div className={styles.videoActions}>
                    <button type="button" className={`button ${active ? "button--outline" : "button--red"} ${styles.videoAction}`}
                      aria-label={`${action}: ${title}`} aria-controls={mediaId}
                      onClick={() => setActiveId((current) => current === id ? null : id)}>
                      <Icon size={15} aria-hidden="true" /> {action}
                    </button>
                    <a className={`button button--outline ${styles.videoAction}`} href={`${tiktokProfileUrl}/video/${id}`}
                      target="_blank" rel="noopener noreferrer" aria-label={`Ver en TikTok: ${title}`}>
                      Ver en TikTok <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </RevealSection>
  );
}
