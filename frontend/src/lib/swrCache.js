/**
 * Cache do SWR guardada neste dispositivo (localStorage).
 *
 * Ao abrir a app, as listas aparecem logo com a última versão conhecida — sem rede (no supermercado)
 * ou enquanto o servidor grátis acorda — e atualizam assim que o servidor responder.
 * Guarda só os dados da família (listas, mercados, histórico…), não as pesquisas de preços.
 * É apagada ao terminar sessão.
 */

const STORAGE_KEY = "carrinho.cache.v1";
const PERSISTED = /^\/api\/(me|stores|lists|items\/open|saved-lists|stats|trips|families\/me)(\/|\?|$)/;
const SAVE_DELAY_MS = 800;

let cache = null;
let saveTimer = null;

function readSaved() {
  try {
    const entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return entries.map(([key, data]) => [key, { data }]);
  } catch {
    return [];
  }
}

function save() {
  clearTimeout(saveTimer);
  if (!cache) return;
  try {
    const entries = [];
    for (const [key, value] of cache) {
      if (typeof key === "string" && PERSISTED.test(key) && value?.data !== undefined) entries.push([key, value.data]);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    /* armazenamento cheio ou bloqueado: a app funciona na mesma, só não guarda */
  }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, SAVE_DELAY_MS);
}

/** Map que se guarda sozinho (com um pequeno atraso, para juntar várias alterações). */
class PersistentCache extends Map {
  set(key, value) {
    super.set(key, value);
    scheduleSave();
    return this;
  }

  delete(key) {
    const removed = super.delete(key);
    scheduleSave();
    return removed;
  }
}

/** Para <SWRConfig value={{ provider: persistentProvider }}>. No servidor, uma cache vazia. */
export function persistentProvider() {
  if (typeof window === "undefined") return new Map();
  if (!cache) {
    cache = new PersistentCache(readSaved());
    // Garante que fica guardado ao sair (no telemóvel, "pagehide"/"hidden" são os únicos fiáveis).
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && save());
  }
  return cache;
}

/** Ao terminar sessão: apaga os dados guardados (para a próxima pessoa não os ver). */
export function clearPersistedCache() {
  clearTimeout(saveTimer);
  cache?.clear();
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nada a fazer */
  }
}
