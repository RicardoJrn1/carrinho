"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/api";

/*
 * Hooks de leitura de dados (SWR). Cada um devolve { data, error, isLoading, mutate }.
 * As listas atualizam sozinhas a cada poucos segundos para que todos os membros
 * da família vejam as alterações uns dos outros.
 */

const LIVE = { refreshInterval: 5000, revalidateOnFocus: true };

export const useStores = () => useSWR("/api/stores", fetcher, { revalidateOnFocus: false });

export const useLists = () => useSWR("/api/lists", fetcher, LIVE);

/**
 * Resumo dos itens em todas as listas da família, com o grupo de cada um (groupId):
 * filtre com sameGroup (lib/groups.js) — cada grupo é separado.
 */
export const OPEN_ITEMS_KEY = "/api/items/open";
export const useOpenItems = () => useSWR(OPEN_ITEMS_KEY, fetcher, { refreshInterval: 10000, revalidateOnFocus: true });

export const useList = (id) => useSWR(id ? `/api/lists/${id}` : null, fetcher, LIVE);

export const useStats = () => useSWR("/api/stats", fetcher);

/** Grupos de listas (ex.: «Casa», «Viagem»), até 5; há sempre pelo menos um. Ver lib/groups.js. */
export const GROUPS_KEY = "/api/groups";
export const useGroups = () => useSWR(GROUPS_KEY, fetcher, { revalidateOnFocus: true });

/** Listas base: uma por grupo e mercado, para começar listas novas com os mesmos itens. */
export const SAVED_LISTS_KEY = "/api/saved-lists";
export const useSavedLists = () => useSWR(SAVED_LISTS_KEY, fetcher);

export const useTrips = () => useSWR("/api/trips", fetcher);

export const useTrip = (id) => useSWR(id ? `/api/trips/${id}` : null, fetcher);

/** Família e membros; atualiza sozinha para o responsável ver pedidos novos. */
export const useFamily = () => useSWR("/api/families/me", fetcher, { refreshInterval: 15000 });

/**
 * Preços por produto. query = null não faz pedido (útil para autocompletar só a partir de 2 letras).
 * source: "own" (os da casa), "estimated" (preços estimados) ou "mixed" (os da casa e, onde não houver, o estimado).
 * limit: máximo de produtos (o servidor devolve 200 por omissão e aceita até 500).
 */
export const usePrices = (query = "", source = "own", limit = null) =>
  useSWR(
    query === null
      ? null
      : `/api/prices?q=${encodeURIComponent(query.trim())}&source=${source}${limit ? `&limit=${limit}` : ""}`,
    fetcher,
    { keepPreviousData: true },
  );

/** { manager }: se o utilizador é administrador (altera os preços estimados e vê a Administração). */
export const usePriceSettings = () => useSWR("/api/prices/settings", fetcher, { revalidateOnFocus: false });

/** Números da app (utilizadores, famílias, compras), só para administradores. enabled = false não faz pedido. */
export const useAdminStats = (enabled = true) =>
  useSWR(enabled ? "/api/admin/stats" : null, fetcher, { revalidateOnFocus: true });

/** Fonte de preços de uma lista ("ESTIMATED" | "OWN") para usePrices. */
export const priceSourceOf = (list) => (list?.priceMode === "OWN" ? "mixed" : "estimated");
