"use client";

import { useEffect } from "react";
import { registerServiceWorker } from "@/lib/pwa";

/** Regista o service worker (public/sw.js) uma vez, ao abrir o site. */
export default function ServiceWorker() {
  useEffect(() => {
    registerServiceWorker();
  }, []);
  return null;
}
