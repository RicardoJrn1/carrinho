/**
 * Cliente HTTP do backend. Todas as chamadas passam por aqui.
 * O Next encaminha /api/* para o backend Java (ver next.config.mjs).
 */

const TOKEN_KEY = "carrinho.token";
export const LOGOUT_EVENT = "carrinho:logout";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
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
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Sem ligação ao servidor. Tente novamente.");
  }

  if (response.status === 401 && token) {
    setToken(null);
    window.dispatchEvent(new Event(LOGOUT_EVENT));
  }

  if (response.status === 204) return null;

  const text = await response.text();
  const data = text ? safeJson(text) : null;

  if (!response.ok) {
    throw new ApiError(response.status, data?.message || defaultMessage(response.status));
  }
  return data;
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
    return "O servidor está a acordar. Tente de novo dentro de alguns segundos.";
  if (status >= 500) return "O servidor está com problemas. Tente daqui a pouco.";
  return "Algo correu mal.";
}
