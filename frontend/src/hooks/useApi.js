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

/** Resumo dos itens em todas as listas da família (para o aviso de item noutro mercado). */
export const OPEN_ITEMS_KEY = "/api/items/open";
export const useOpenItems = () => useSWR(OPEN_ITEMS_KEY, fetcher, { refreshInterval: 10000, revalidateOnFocus: true });

export const useList = (id) => useSWR(id ? `/api/lists/${id}` : null, fetcher, LIVE);

export const useStats = () => useSWR("/api/stats", fetcher);

/** Listas base guardadas (uma por mercado + "sem preferência"). */
export const SAVED_LISTS_KEY = "/api/saved-lists";
export const useSavedLists = () => useSWR(SAVED_LISTS_KEY, fetcher);

export const useTrips = () => useSWR("/api/trips", fetcher);

export const useTrip = (id) => useSWR(id ? `/api/trips/${id}` : null, fetcher);

/** Família e membros; atualiza sozinha para o responsável ver pedidos novos. */
export const useFamily = () => useSWR("/api/families/me", fetcher, { refreshInterval: 15000 });

/** query = null não faz pedido (útil para autocompletar só a partir de 2 letras). */
export const usePrices = (query = "") =>
  useSWR(query === null ? null : `/api/prices?q=${encodeURIComponent(query.trim())}`, fetcher, {
    keepPreviousData: true,
  });
