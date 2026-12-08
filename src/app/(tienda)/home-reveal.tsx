"use client";

import { inView } from "motion";
import { animate } from "motion/mini";
import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";

const headingDuration = 0.34;
const itemDuration = 0.42;
const itemStaggerMs = 105;
const revealEase = [0.18, 0.78, 0.26, 1] as const;

export function HomeRevealSection(props: ComponentPropsWithoutRef<"section">) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!section || preference.matches || !window.IntersectionObserver || !Element.prototype.animate) return;

    const heading = section.querySelector<HTMLElement>("[data-reveal-heading]");
    const items = Array.from(section.querySelectorAll<HTMLElement>("[data-reveal-list] > *, [data-reveal-item]"));
    const elements = heading ? [heading, ...items] : items;
    // Keep already-painted content visible on reload, restored scroll and anchor visits.
    const waiting = new Set(elements.filter((element) => element.getBoundingClientRect().top >= window.innerHeight));
    if (!waiting.size) return;

    const running = new Map<HTMLElement, ReturnType<typeof animate>>();
    let nextItemAt = 0;

    function reveal(element: HTMLElement, duration: number, distance: number, delay = 0) {
      if (!waiting.delete(element)) return;
      const playback = animate(element, {
        opacity: [0, 1],
        transform: [`translateY(${distance}px)`, "none"],
      }, { duration, delay, ease: revealEase });
      running.set(element, playback);
      void playback.then(() => {
        running.delete(element);
        delete element.dataset.revealPending;
      });
    }

    function revealHeading() {
      if (!heading || !waiting.has(heading)) return;
      reveal(heading, headingDuration, 10);
      nextItemAt = performance.now() + headingDuration * 1000;
    }

    const stopObserving = inView(Array.from(waiting), (element) => {
      const item = element as HTMLElement;
      if (!waiting.has(item)) return;
      revealHeading();
      if (item === heading) return;

      const now = performance.now();
      const startAt = Math.max(now, nextItemAt);
      nextItemAt = startAt + itemStaggerMs;
      reveal(item, itemDuration, 14, (startAt - now) / 1000);
    });
    for (const element of waiting) element.dataset.revealPending = "";

    function showImmediately(element: HTMLElement) {
      waiting.delete(element);
      delete element.dataset.revealPending;
      running.get(element)?.cancel();
      running.delete(element);
    }

    function stopMotion() {
      stopObserving();
      for (const element of elements) showImmediately(element);
    }

    function onPreferenceChange(event: MediaQueryListEvent) {
      if (event.matches) stopMotion();
    }

    function onFocus(event: FocusEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const parent = elements.find((element) => element.contains(target));
      if (parent) {
        if (heading) showImmediately(heading);
        showImmediately(parent);
      }
    }

    preference.addEventListener("change", onPreferenceChange);
    section.addEventListener("focusin", onFocus);
    return () => {
      preference.removeEventListener("change", onPreferenceChange);
      section.removeEventListener("focusin", onFocus);
      stopMotion();
    };
  }, []);

  return <section ref={sectionRef} {...props} />;
}
