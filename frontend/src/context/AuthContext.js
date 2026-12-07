"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, LOGOUT_EVENT, setToken, wakeServer } from "@/lib/api";
import { outbox } from "@/lib/outbox";
import { clearPersistedCache } from "@/lib/swrCache";
import { useActivity } from "./ActivityContext";

const AuthContext = createContext(null);

/** Com sessão iniciada, confirma o estado no servidor de tempos a tempos (aprovação, remoção da família…). */
const RECHECK_MS = 15000;
/** Servidor a acordar: tenta de 3 em 3 s durante ~1,5 minutos. */
const WAKE_RETRY_MS = 3000;
const WAKE_ATTEMPTS = 30;
/** Se o servidor não responder neste tempo, mostra logo o aviso "A acordar o servidor…". */
const SLOW_MS = 2500;
/** Último utilizador conhecido neste dispositivo: a app abre logo, mesmo sem rede. */
const USER_KEY = "carrinho.user";

function readCachedUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

function writeCachedUser(user) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch {
    /* sem armazenamento: só não abre offline */
  }
}

/** Ao sair (ou com a sessão expirada): apaga tudo o que ficou guardado deste utilizador no dispositivo. */
function clearLocalData() {
  writeCachedUser(null);
  clearPersistedCache();
  outbox.clear();
}

/**
 * Guarda o utilizador autenticado.
 * status: "loading" | "waking" | "anonymous" | "signedOut" | "removed" | "authenticated"
 *  - waking:    o servidor ainda não respondeu (está a acordar); a app espera e tenta de novo
 *  - anonymous: sem sessão (ou sessão expirada)
 *  - signedOut: a pessoa clicou em "Terminar sessão"
 *  - removed:   foi removida da família pelo responsável (e não tem conta própria)
 */
export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [status, setStatus] = useState("loading");
  const { idle, isIdle } = useActivity();

  // Só atualiza se algo mudou (evita redesenhar a app inteira a cada verificação).
  const setUser = useCallback((next) => {
    setUserState((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, []);

  // Guarda o utilizador no dispositivo para a próxima abertura (ver refresh).
  useEffect(() => {
    if (user) writeCachedUser(user);
  }, [user]);

  /**
   * Confirma a sessão no arranque. No alojamento grátis o servidor "adormece" e pode levar
   * até ~1 minuto a acordar: enquanto não responder, fica em "waking" e tenta outra vez,
   * em vez de mandar a pessoa para o login. Só a sessão inválida (401/403) termina a sessão.
   */
  const refresh = useCallback(async () => {
    if (!getToken()) {
      // Vai aparecer o login: acorda já o servidor, para estar pronto quando a pessoa carregar em "Entrar".
      wakeServer();
      setUser(null);
      setStatus("anonymous");
      return;
    }
    // Já entrou neste dispositivo: abre logo com os dados guardados (sem rede, ou com o servidor a
    // acordar) e confirma a sessão em segundo plano. Sessão expirada (401) → volta ao login.
    const cached = readCachedUser();
    if (cached) {
      setUser(cached);
      setStatus("authenticated");
      try {
        setUser(await api("/api/me"));
      } catch {
        /* sem rede: continua com os dados guardados; o 401 é tratado pelo evento de logout */
      }
      return;
    }
    // O servidor a dormir não falha logo — fica à espera. Passado um pouco, explica porquê.
    const slow = setTimeout(() => setStatus((s) => (s === "loading" ? "waking" : s)), SLOW_MS);
    try {
      for (let attempt = 1; ; attempt++) {
        try {
          setUser(await api("/api/me"));
          setStatus("authenticated");
          return;
        } catch (e) {
          if (e.status === 401 || e.status === 403 || attempt >= WAKE_ATTEMPTS) {
            setUser(null);
            setStatus("anonymous");
            return;
          }
          setStatus("waking");
          await new Promise((resolve) => setTimeout(resolve, WAKE_RETRY_MS));
        }
      }
    } finally {
      clearTimeout(slow);
    }
  }, [setUser]);

  /** Volta a ler o utilizador sem mexer no estado da sessão (falhas momentâneas são ignoradas). */
  const reloadUser = useCallback(async () => {
    if (!getToken()) return;
    try {
      setUser(await api("/api/me"));
    } catch {
      /* sem rede: tenta outra vez na próxima verificação */
    }
  }, [setUser]);

  useEffect(() => {
    refresh();
    const onLogout = () => {
      clearLocalData();
      setUser(null);
      setStatus("anonymous");
    };
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout);
  }, [refresh, setUser]);

  // Verificação periódica — só enquanto a pessoa está a usar a app (ver ActivityContext).
  useEffect(() => {
    if (status !== "authenticated") return;
    const id = setInterval(() => {
      if (!isIdle()) reloadUser();
    }, RECHECK_MS);
    return () => clearInterval(id);
  }, [status, reloadUser, isIdle]);

  // Ao voltar de um período inativo, confirma logo a sessão (aprovação, remoção…).
  useEffect(() => {
    if (status === "authenticated" && !idle) reloadUser();
  }, [idle, status, reloadUser]);

  const handleAuth = useCallback(
    ({ token, user }) => {
      clearLocalData(); // dados de outra sessão neste dispositivo não se misturam
      setToken(token);
      setUser(user);
      setStatus("authenticated");
      return user;
    },
    [setUser],
  );

  const login = useCallback(
    async (username, password) =>
      handleAuth(await api("/api/auth/login", { method: "POST", body: { username, password } })),
    [handleAuth],
  );

  const register = useCallback(
    async (username, password) =>
      handleAuth(await api("/api/auth/register", { method: "POST", body: { username, password } })),
    [handleAuth],
  );

  /** Entrar só com o código da família + nome (cria o membro na primeira vez). */
  const loginWithFamilyCode = useCallback(
    async (inviteCode, name) =>
      handleAuth(await api("/api/auth/family", { method: "POST", body: { inviteCode, name } })),
    [handleAuth],
  );

  /** reason: "removed" quando a pessoa foi removida da família (o login mostra um aviso). */
  const logout = useCallback(
    (reason) => {
      setToken(null);
      clearLocalData();
      setUser(null);
      setStatus(reason === "removed" ? "removed" : "signedOut");
    },
    [setUser],
  );

  const value = useMemo(
    () => ({ user, status, setUser, login, register, loginWithFamilyCode, logout, refresh, reloadUser }),
    [user, status, setUser, login, register, loginWithFamilyCode, logout, refresh, reloadUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth tem de ser usado dentro de <AuthProvider>");
  return ctx;
}
