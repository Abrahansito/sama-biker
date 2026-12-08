"use client";

import { useEffect, useState, type ReactNode } from "react";
import styles from "./admin.module.css";

const expiredUrl = "/admin?sesion=vencida";
const activityEvents = ["pointerdown", "keydown", "input", "wheel"] as const;

export function SessionTimeout({ remainingMs, children }: { remainingMs: number; children: ReactNode }) {
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    let deadline = Date.now() + remainingMs;
    let timer: number;
    let lastReport = 0;
    let reporting = false;
    let leaving = false;
    const controller = new AbortController();
    const tabs = typeof BroadcastChannel === "function" ? new BroadcastChannel("samabikers-admin-session") : null;

    function lock() {
      if (leaving) return;
      leaving = true;
      setLocked(true);
      window.location.replace(expiredUrl);
    }

    function schedule() {
      window.clearTimeout(timer);
      timer = window.setTimeout(lock, Math.max(0, deadline - Date.now()));
    }

    function receiveDeadline(next: unknown) {
      if (typeof next !== "number" || !Number.isSafeInteger(next) || next <= deadline || leaving) return;
      deadline = next;
      schedule();
    }

    async function report(event: Event) {
      if (!event.isTrusted || document.visibilityState !== "visible" || leaving) return;
      const now = Date.now();
      if (now >= deadline) return lock();
      if (reporting || now - lastReport < 30_000) return;

      lastReport = now;
      reporting = true;
      try {
        const response = await fetch("/admin/actividad", {
          method: "POST",
          headers: { "X-Admin-Activity": "1" },
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403) return lock();
        if (response.ok) {
          const data = await response.json();
          const next = Date.now() + data.remainingMs;
          receiveDeadline(next);
          tabs?.postMessage(next);
        }
      } catch {
        // Without a server response the current deadline still applies.
      } finally {
        reporting = false;
      }
    }

    if (tabs) tabs.onmessage = ({ data }) => receiveDeadline(data);
    for (const event of activityEvents) window.addEventListener(event, report, { passive: true });
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("pageshow", schedule);
    schedule();

    return () => {
      leaving = true;
      controller.abort();
      window.clearTimeout(timer);
      tabs?.close();
      for (const event of activityEvents) window.removeEventListener(event, report);
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener("pageshow", schedule);
    };
  }, [remainingMs]);

  if (locked) {
    return <main className={styles.sessionLocked} role="status">Sesión cerrada por inactividad.</main>;
  }

  return children;
}
