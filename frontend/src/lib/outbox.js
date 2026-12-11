import { api, isRetryable } from "./api";
import { connection } from "./connection";
import { t } from "./i18n";

/**
 * Fila de alterações aos itens (riscar, adicionar, editar, apagar).
 *
 * Cada alteração aparece logo no ecrã (atualização otimista) e entra nesta fila, que a envia ao
 * servidor por ordem. Sem rede (ou com o servidor a acordar), as alterações ficam guardadas neste
 * dispositivo e são enviadas sozinhas quando a ligação voltar — mesmo depois de fechar a app.
 *
 * Itens criados sem rede têm um id provisório ("temp-…"). Quando o servidor responde com o id real,
 * as alterações seguintes a esse item (ex.: riscá-lo) passam a usar o id real.
 */

const STORAGE_KEY = "carrinho.outbox";
const RETRY_MS = 15000;
const MAX_ID_MAP = 200;

let ops = []; // [{ id, method, path, body, tempId? }]
let idMap = {}; // id provisório → id real
let flushing = false;
let flushPromise = null; // envio em curso (para quem quiser esperar que acabe)
let retryTimer = null;
let loaded = false;
const waiting = new Map(); // op.id → resolve
const listeners = new Set();
const errorListeners = new Set();
const drainedListeners = new Set();
let nextOpId = 0;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved) {
      ops = saved.ops || [];
      idMap = saved.idMap || {};
    }
  } catch {
    /* sem armazenamento: a fila vale só enquanto a página estiver aberta */
  }
}

function save() {
  try {
    if (ops.length || Object.keys(idMap).length) localStorage.setItem(STORAGE_KEY, JSON.stringify({ ops, idMap }));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* idem */
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

/** Troca ids provisórios pelos reais ("/api/items/temp-17…" → "/api/items/42"). */
function resolveTemp(path) {
  return path.replace(/temp-\d+/g, (temp) => idMap[temp] ?? temp);
}

function settle(op, result) {
  const resolve = waiting.get(op.id);
  waiting.delete(op.id);
  resolve?.(result);
}

function scheduleRetry() {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => outbox.flush(), RETRY_MS);
}

/** Envia as alterações da fila por ordem (ver outbox.flush). */
async function sendAll() {
  flushing = true;
  let sent = 0;
  try {
    while (ops.length) {
      const op = ops[0];
      const path = resolveTemp(op.path);
      if (/temp-\d+/.test(path)) {
        // O item provisório nunca chegou a ser criado (o servidor recusou-o): ignora.
        ops.shift();
        save();
        settle(op, { status: "done" });
        continue;
      }
      try {
        const data = await api(path, { method: op.method, body: op.body });
        if (op.tempId && data?.id != null) {
          idMap[op.tempId] = data.id;
          const keys = Object.keys(idMap);
          if (keys.length > MAX_ID_MAP) delete idMap[keys[0]];
        }
        ops.shift();
        sent++;
        save();
        notify();
        settle(op, { status: "done", data });
      } catch (error) {
        if (isRetryable(error)) {
          // Sem rede: as que faltam ficam guardadas e voltam a ser tentadas mais tarde.
          ops.forEach((pendingOp) => settle(pendingOp, { status: "queued" }));
          scheduleRetry();
          break;
        }
        ops.shift();
        save();
        notify();
        // Apagar algo que já não existe não é um problema.
        if (error.status === 404 && op.method === "DELETE") {
          settle(op, { status: "done" });
        } else {
          if (!waiting.has(op.id)) errorListeners.forEach((listener) => listener(error));
          settle(op, { status: "failed", error });
        }
      }
    }
  } finally {
    flushing = false;
    notify();
    if (ops.length === 0 && sent > 0) drainedListeners.forEach((listener) => listener());
  }
}

export const outbox = {
  pendingCount() {
    load();
    return ops.length;
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /** Id real de um item criado com id provisório ("temp-…"), se o servidor já respondeu; senão o próprio id. */
  resolveId(id) {
    load();
    return typeof id === "string" && id.startsWith("temp-") ? (idMap[id] ?? id) : id;
  },

  /** Alteração que já estava na fila e o servidor recusou (ex.: item apagado por outra pessoa). */
  onError(listener) {
    errorListeners.add(listener);
    return () => errorListeners.delete(listener);
  },

  /** A fila ficou vazia depois de enviar alterações (altura de atualizar os dados do ecrã). */
  onDrained(listener) {
    drainedListeners.add(listener);
    return () => drainedListeners.delete(listener);
  },

  /**
   * Junta uma alteração à fila e tenta enviá-la. Resolve com:
   *  { status: "done", data }  — o servidor aceitou;
   *  { status: "queued" }      — sem rede: fica guardada e é enviada depois;
   *  { status: "failed", error } — o servidor recusou (ex.: dados inválidos).
   */
  enqueue({ method, path, body, tempId }) {
    load();
    const op = { id: `${Date.now()}-${++nextOpId}`, method, path, body, tempId };
    ops.push(op);
    save();
    notify();
    const result = new Promise((resolve) => waiting.set(op.id, resolve));
    // Se já está a enviar, esta segue a seguir (mantém a ordem) e só responde quando for enviada:
    // assim quem a pediu sabe quando o servidor a aceitou (e atualiza os dados, ex.: o total na página inicial).
    // Se faltar a rede pelo caminho, todas as que faltam respondem "queued".
    outbox.flush();
    return result;
  },

  /** Envia as alterações por ordem; pára na primeira que falhar por falta de rede. Se já está a enviar, espera. */
  flush() {
    load();
    if (flushing) return flushPromise;
    if (ops.length === 0) return Promise.resolve();
    flushPromise = sendAll();
    return flushPromise;
  },
  /** Ao terminar sessão: esquece as alterações por enviar deste dispositivo. */
  clear() {
    ops = [];
    idMap = {};
    clearTimeout(retryTimer);
    waiting.forEach((resolve) => resolve({ status: "failed", error: new Error(t("Sessão terminada")) }));
    waiting.clear();
    save();
    notify();
  },
};

// A ligação voltou (o browser avisou, ou um pedido chegou ao servidor): envia o que ficou guardado.
connection.subscribe(() => {
  if (connection.getSnapshot().online) outbox.flush();
});
