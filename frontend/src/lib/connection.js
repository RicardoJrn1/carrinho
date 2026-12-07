/**
 * Estado da ligação ao servidor, para o aviso no topo do ecrã e para a fila de alterações.
 *  - online: o último pedido chegou ao servidor (ou o browser diz que há rede);
 *  - slow:   há um pedido à espera há mais de SLOW_AFTER_MS (ex.: o servidor grátis a acordar).
 * Atualizado pelo cliente HTTP (lib/api.js) a cada pedido.
 */

const SLOW_AFTER_MS = 3000;
const SERVER_STATE = Object.freeze({ online: true, slow: false });

let state = {
  online: typeof navigator === "undefined" ? true : navigator.onLine !== false,
  slow: false,
};
const listeners = new Set();
const pending = new Map(); // pedido → hora de início
let nextId = 0;
let slowTimer = null;

function emit(patch) {
  const next = { ...state, ...patch };
  if (next.online === state.online && next.slow === state.slow) return;
  state = next;
  listeners.forEach((listener) => listener());
}

/** Volta a ver se algum pedido já está à espera há muito tempo (e agenda a próxima verificação). */
function checkSlow() {
  clearTimeout(slowTimer);
  if (pending.size === 0) return emit({ slow: false });
  const oldest = Math.min(...pending.values());
  const waited = Date.now() - oldest;
  emit({ slow: waited >= SLOW_AFTER_MS });
  if (waited < SLOW_AFTER_MS) slowTimer = setTimeout(checkSlow, SLOW_AFTER_MS - waited + 20);
}

export const connection = {
  getSnapshot: () => state,
  getServerSnapshot: () => SERVER_STATE,
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /**
   * Regista o início de um pedido. Devolve a função a chamar no fim, com o resultado:
   * "ok" (o servidor respondeu), "offline" (sem rede) ou "waking" (o servidor ainda não está pronto).
   */
  requestStarted() {
    const id = ++nextId;
    pending.set(id, Date.now());
    checkSlow();
    return (result) => {
      pending.delete(id);
      if (result === "ok") emit({ online: true });
      else if (result === "offline") emit({ online: false });
      checkSlow();
    };
  },
};

if (typeof window !== "undefined") {
  window.addEventListener("offline", () => emit({ online: false }));
  window.addEventListener("online", () => emit({ online: true }));
}
