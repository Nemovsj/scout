"use client";

import { useEffect } from "react";

/**
 * Registers the service worker (public/sw.js) in production builds.
 * It adds the offline fallback page and makes Scout installable.
 *
 * Skipped in development: dev chunk names are not content-hashed, so the
 * worker's cache-first rule for /_next/static would serve stale code.
 * Registration also quietly fails on plain HTTP origins (like a LAN IP),
 * because browsers only allow service workers on HTTPS or localhost.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Not available here (for example plain HTTP on the local network).
      });
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
