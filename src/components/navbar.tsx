"use client";

import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { navigation } from "@/lib/store";

function subscribeScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

export function Navbar() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const menu = useRef<HTMLDialogElement>(null);
  const scrolled = useSyncExternalStore(subscribeScroll, () => window.scrollY > 40, () => false);

  useEffect(() => {
    const desktop = window.matchMedia("(width > 760px)");
    const closeOnDesktop = () => { if (desktop.matches) menu.current?.close(); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  function links() {
    return navigation.map(({ href, label }) => {
      const active = href === pathname || (href === "/catalogo" && pathname.startsWith("/producto/"));
      return (
        <Link key={href} href={href} aria-current={href === pathname ? "page" : undefined}
          className={active ? "nav-link is-active" : "nav-link"} onClick={() => menu.current?.close()}>
          {label}
        </Link>
      );
    });
  }

  return (
    <header className={`site-header${!onHome || scrolled ? " site-header--solid" : ""}`}>
      <div className="nav-inner">
        <Link href="/" className="brand-link" aria-label="Sama Bikers, inicio">
          <Image src="/imagen/Bikerr.png" alt="Sama Bikers" width={136} height={79} priority />
        </Link>
        <nav aria-label="Navegación principal" className="nav-desktop">
          {links()}
          <Link href="/contacto" className="button button--red nav-cta"><span>Cotizar ahora</span></Link>
        </nav>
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
          <Image src="/imagen/Bikerr.png" alt="Sama Bikers" width={84} height={49} />
          <button type="button" className="icon-button" aria-label="Cerrar menú" onClick={() => menu.current?.close()}>
            <X aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Navegación móvil" className="mobile-links">
          {links()}
          <Link href="/contacto" className="button button--red" onClick={() => menu.current?.close()}>Cotizar ahora</Link>
        </nav>
      </dialog>
    </header>
  );
}
