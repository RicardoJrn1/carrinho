/**
 * Cliente HTTP do backend. Todas as chamadas passam por aqui.
 * O Next encaminha /api/* para o backend Java (ver next.config.mjs).
 */

import { connection } from "./connection";
import { t, translateServerMessage } from "./i18n";

const TOKEN_KEY = "carrinho.token";
export const LOGOUT_EVENT = "carrinho:logout";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Servidor ainda não está pronto (o alojamento grátis a acordar): a Vercel responde 502/503/504. */
const WAKING_STATUS = new Set([502, 503, 504]);

/**
 * Erros que se resolvem a tentar mais tarde: sem rede (status 0) ou servidor a acordar.
 * As alterações nesta situação ficam guardadas na fila (lib/outbox.js) em vez de falharem.
 */
export function isRetryable(error) {
  return error?.status === 0 || WAKING_STATUS.has(error?.status);
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* modo privado: a sessão dura só enquanto a página estiver aberta */
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { Accept: "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response;
  const finished = connection.requestStarted();
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    finished("offline");
    throw new ApiError(0, t("Sem ligação ao servidor. Tente novamente."));
  }
  finished(WAKING_STATUS.has(response.status) ? "waking" : "ok");

  if (response.status === 401 && token) {
    if (path === SESSION_PATH) expireSession(token);
    else confirmSession(token);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  const data = text ? safeJson(text) : null;

  if (!response.ok) {
    // As mensagens do servidor vêm em PT-PT: traduzidas aqui se o idioma for outro.
    throw new ApiError(response.status, data?.message ? translateServerMessage(data.message) : defaultMessage(response.status));
  }
  return data;
}

/** Rota que diz se a sessão é válida. */
const SESSION_PATH = "/api/me";

/** Sessão expirada: apaga o token e avisa a app (o AuthContext volta ao login). */
function expireSession(token) {
  if (getToken() !== token) return; // entretanto já entrou outra sessão
  setToken(null);
  window.dispatchEvent(new Event(LOGOUT_EVENT));
}

let confirming = null;

/**
 * Um 401 noutra rota nem sempre quer dizer sessão expirada (ex.: uma rota nova que o servidor ainda
 * não tem, enquanto a atualização do backend não chega). Só termina a sessão se /api/me também recusar.
 */
function confirmSession(token) {
  if (confirming) return;
  confirming = fetch(SESSION_PATH, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` } })
    .then((r) => {
      if (r.status === 401) expireSession(token);
    })
    .catch(() => {
      /* sem rede: confirma-se no próximo pedido */
    })
    .finally(() => {
      confirming = null;
    });
}

/**
 * "Acorda" o servidor sem esperar pela resposta. No alojamento grátis o backend dorme
 * quando ninguém o usa; assim começa a arrancar enquanto a pessoa ainda está a escrever.
 * /api/health não toca na base de dados.
 */
export function wakeServer() {
  fetch("/api/health", { cache: "no-store" }).catch(() => {});
}

/** Fetcher para o SWR: useSWR("/api/lists", fetcher) */
export const fetcher = (path) => api(path);

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function defaultMessage(status) {
  if (status === 401) return "Sessão expirada. Entre novamente.";
  if (status === 403) return "Sem permissão.";
  if (status === 404) return "Não encontrado.";
  if (status === 502 || status === 503 || status === 504)
    return t("O servidor está a acordar. Tente de novo dentro de alguns segundos.");
  if (status >= 500) return "O servidor está com problemas. Tente daqui a pouco.";
  return t("Algo correu mal.");
}
