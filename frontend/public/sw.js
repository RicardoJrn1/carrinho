/*
 * Service worker do Carrinho: deixa a app abrir sem rede (ex.: dentro do supermercado).
 *
 *  - Ficheiros do site (/_next/static, logótipos, ícones): guardados na 1.ª vez e servidos daqui
 *    (têm nomes únicos por versão, nunca mudam).
 *  - Páginas: vai à rede primeiro (para ter sempre a versão nova); sem rede — ou com rede muito
 *    lenta — usa a última guardada.
 *  - Dados (/api): NÃO passam por aqui. A app guarda-os à parte (lib/swrCache.js) e guarda as
 *    alterações feitas sem rede numa fila (lib/outbox.js).
 *
 * Mudou a lógica deste ficheiro? Aumente VERSION para apagar as caches antigas.
 */
const VERSION = "v1";
const STATIC_CACHE = `carrinho-static-${VERSION}`;
const PAGES_CACHE = `carrinho-pages-${VERSION}`;
const NAVIGATION_TIMEOUT_MS = 4000;
const MAX_STATIC_ENTRIES = 400;

self.addEventListener("install", (event) => {
  event.waitUntil(precache(["/app"]).finally(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("carrinho-") && !k.endsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// A app pede para guardar já as páginas das listas, para abrirem sem rede mesmo sem as ter visitado.
self.addEventListener("message", (event) => {
  if (event.data?.type === "precache" && Array.isArray(event.data.urls)) {
    event.waitUntil(precache(event.data.urls));
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(event, request));
  }
  // O resto (ex.: pedidos internos do Next ao mudar de página) vai à rede. Sem rede, o Next
  // recarrega a página "à moda antiga" e aí entra o networkFirstPage.
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/logos/") ||
    /\.(?:svg|png|webp|ico|woff2)$/.test(url.pathname)
  );
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    trim(cache);
  }
  return response;
}

async function networkFirstPage(event, request) {
  const cache = await caches.open(PAGES_CACHE);
  const network = fetch(request).then(async (response) => {
    if (response.ok && response.headers.get("content-type")?.includes("text/html")) {
      await cache.put(pageKey(request.url), response.clone());
    }
    return response;
  });
  event.waitUntil(network.catch(() => {}));

  const cached = await cache.match(pageKey(request.url));
  try {
    // Com rede lenta e uma cópia guardada, não fica à espera para sempre.
    return cached ? await Promise.race([network, timeout(NAVIGATION_TIMEOUT_MS)]) : await network;
  } catch {
    if (cached) return cached;
    // Página nunca guardada (ex.: uma lista nova aberta pela 1.ª vez sem rede): abre as listas.
    return (await cache.match("/app")) || Response.error();
  }
}

/** Guarda páginas (e os ficheiros que elas usam) que ainda não estão guardadas. */
async function precache(urls) {
  const pages = await caches.open(PAGES_CACHE);
  for (const url of urls) {
    try {
      if (await pages.match(url)) continue;
      const response = await fetch(url, { credentials: "same-origin" });
      if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) continue;
      const html = await response.clone().text();
      await pages.put(url, response);
      await precacheAssets(html);
    } catch {
      /* sem rede agora: fica para a próxima */
    }
  }
}

/** Scripts, estilos e fontes referidos numa página (incluindo os que o Next carrega a seguir). */
async function precacheAssets(html) {
  const cache = await caches.open(STATIC_CACHE);
  const found = new Set();
  for (const match of html.matchAll(/\/_next\/static\/[^"'\\\s)]+/g)) found.add(match[0]);
  for (const match of html.matchAll(/["']static\/(?:chunks|css|media)\/[^"'\\\s)]+/g)) found.add(`/_next/${match[0].slice(1)}`);
  for (const url of found) {
    try {
      if (await cache.match(url)) continue;
      const response = await fetch(url);
      if (response.ok) await cache.put(url, response);
    } catch {
      /* idem */
    }
  }
  trim(cache);
}

/** Só o caminho: "/app/lista/5?x=1" e "/app/lista/5" são a mesma página guardada. */
function pageKey(url) {
  return new URL(url).pathname;
}

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));
}

/** Não deixa a cache crescer sem fim (versões antigas dos ficheiros saem primeiro). */
async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_STATIC_ENTRIES; i++) await cache.delete(keys[i]);
}
