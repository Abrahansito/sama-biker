"use client";

import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { generalQuoteUrl, navigation, storeBrand } from "@/lib/store";

function subscribeScroll(onScroll: () => void) {
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}

export function Navbar() {
  const segment = useSelectedLayoutSegment();
  const scrolled = useSyncExternalStore(subscribeScroll, () => window.scrollY > 40, () => false);
  const menu = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(width > 760px)");
    const closeOnDesktop = () => { if (desktop.matches) menu.current?.close(); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  function links() {
    return navigation.map(({ href, label }) => {
      const current = href === `/${segment ?? ""}`;
      const active = current || (href === "/catalogo" && segment === "producto");
      return (
        <Link key={href} href={href} aria-current={current ? "page" : undefined}
          className={active ? "nav-link is-active" : "nav-link"} onClick={() => menu.current?.close()}>
          {label}
        </Link>
      );
    });
  }

  function quote(placement: "desktop" | "mobile") {
    return (
      <a className={`button nav-cta nav-cta--${placement}`} href={generalQuoteUrl} target="_blank" rel="noopener noreferrer"
        aria-label="Cotizar por WhatsApp" onClick={placement === "mobile" ? () => menu.current?.close() : undefined}>
        <WhatsAppIcon size={18} /> Cotizar ahora
      </a>
    );
  }

  return (
    <header className="site-header" data-scrolled={scrolled || undefined}>
      <div className="nav-inner">
        <Link href="/" className="brand-link" aria-label={`${storeBrand.name}, inicio`}>
          <Image src={storeBrand.logo} alt={storeBrand.name} width={112} height={65} preload />
        </Link>
        <nav aria-label="Navegación principal" className="nav-desktop">
          {links()}
        </nav>
        {quote("desktop")}
        <button type="button" className="icon-button menu-trigger" aria-label="Abrir menú"
          aria-haspopup="dialog" aria-controls="mobile-menu" onClick={() => menu.current?.showModal()}>
          <Menu aria-hidden="true" />
        </button>
      </div>
      <dialog id="mobile-menu" ref={menu} className="mobile-menu" aria-label="Menú principal"
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
          if (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom) {
            event.currentTarget.close();
          }
        }}>
        <div className="mobile-menu-top">
          <Image src={storeBrand.logo} alt={storeBrand.name} width={84} height={49} />
          <button type="button" className="icon-button" aria-label="Cerrar menú" onClick={() => menu.current?.close()}>
            <X aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Navegación móvil" className="mobile-links">
          {links()}
          {quote("mobile")}
        </nav>
      </dialog>
    </header>
  );
}
