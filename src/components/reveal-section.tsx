"use client";

import { inView } from "motion";
import { animate } from "motion/mini";
import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";

const headingDuration = 0.34;
const itemDuration = 0.42;
const itemStaggerMs = 105;
const revealEase = [0.18, 0.78, 0.26, 1] as const;
const itemSelector = "[data-reveal-list] > *, [data-reveal-item]";

type Props = ComponentPropsWithoutRef<"section"> & {
  animateVisible?: boolean;
  streamedItems?: boolean;
};

export function RevealSection({ animateVisible = false, streamedItems = false, ...props }: Props) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!section || preference.matches || !window.IntersectionObserver || !Element.prototype.animate) return;

    const heading = section.querySelector<HTMLElement>("[data-reveal-heading]");
    const getItems = () => Array.from(section.querySelectorAll<HTMLElement>(itemSelector));
    const waiting = new Map<HTMLElement, boolean>();
    const running = new Map<HTMLElement, ReturnType<typeof animate>>();
    const stopObserving: (() => void)[] = [];
    let streamObserver: MutationObserver | undefined;
    let nextItemAt = 0;

    function reveal(element: HTMLElement, duration: number, distance: number, delay = 0) {
      const wasVisible = waiting.get(element);
      if (wasVisible === undefined) return;
      waiting.delete(element);
      const playback = animate(element, {
        opacity: [wasVisible ? 0.78 : 0, 1],
        ...(!wasVisible && { translate: [`0 ${distance}px`, "none"] }),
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

    function watch(elements: HTMLElement[]) {
      const targets = elements.filter((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        if (bottom <= 0 || element.contains(document.activeElement)) return false;
        const visible = top < window.innerHeight;
        if (visible && !animateVisible) return false;

        waiting.set(element, visible);
        // Content already on screen stays readable during the entrance.
        if (!visible) element.dataset.revealPending = "";
        return true;
      });
      if (!targets.length) return;

      stopObserving.push(inView(targets, (element) => {
        const item = element as HTMLElement;
        if (!waiting.has(item)) return;
        revealHeading();
        if (item === heading) return;

        const now = performance.now();
        const startAt = Math.max(now, nextItemAt);
        nextItemAt = startAt + itemStaggerMs;
        reveal(item, itemDuration, 14, (startAt - now) / 1000);
      }));
    }

    const items = getItems();
    watch(heading ? [heading, ...items] : items);
    if (streamedItems && !items.length) {
      // Observe the first streamed results, not subsequent search and filter updates.
      streamObserver = new MutationObserver(() => {
        const loaded = getItems();
        if (!loaded.length) return;
        streamObserver?.disconnect();
        watch(loaded);
      });
      streamObserver.observe(section, { childList: true, subtree: true });
    }

    function showImmediately(element: HTMLElement) {
      waiting.delete(element);
      delete element.dataset.revealPending;
      running.get(element)?.cancel();
      running.delete(element);
    }

    function stopMotion() {
      streamObserver?.disconnect();
      for (const stop of stopObserving) stop();
      for (const element of waiting.keys()) showImmediately(element);
      for (const element of running.keys()) showImmediately(element);
    }

    function onPreferenceChange(event: MediaQueryListEvent) {
      if (event.matches) stopMotion();
    }

    function onFocus(event: FocusEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-reveal-controls]")) {
        stopMotion();
        return;
      }
      const parent = Array.from(waiting.keys()).find((element) => element.contains(target))
        ?? Array.from(running.keys()).find((element) => element.contains(target));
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
  }, [animateVisible, streamedItems]);

  return <section ref={sectionRef} {...props} />;
}
