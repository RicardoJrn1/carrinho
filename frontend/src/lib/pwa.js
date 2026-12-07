/**
 * Service worker (public/sw.js): deixa a app abrir sem rede.
 * Só em produção — em desenvolvimento ia guardar versões antigas e atrapalhar.
 */
const ENABLED = process.env.NODE_ENV === "production";

export function registerServiceWorker() {
  if (!ENABLED || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch(() => {
    /* sem service worker a app funciona na mesma, só não abre sem rede */
  });
}

/** Pede ao service worker para guardar já estas páginas (ex.: as listas), para abrirem sem rede. */
export function precachePages(urls) {
  if (!ENABLED || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.ready
    .then((registration) => registration.active?.postMessage({ type: "precache", urls }))
    .catch(() => {});
}
