"use client";

import { useCallback } from "react";
import { useSWRConfig } from "swr";
import { api } from "@/lib/api";
import { lineTotal } from "@/lib/totals";
import { useToast } from "@/components/ui/Toast";
import { OPEN_ITEMS_KEY } from "@/hooks/useApi";

/**
 * Ações sobre os itens de uma lista, com atualização otimista:
 * o ecrã muda na hora e só depois confirma com o servidor
 * (se falhar, volta ao estado anterior e mostra o erro).
 */
export function useListActions(listId, mutate) {
  const toast = useToast();
  const { mutate: globalMutate } = useSWRConfig();

  const patchLocal = useCallback(
    (itemId, changes) =>
      (list) => ({
        ...list,
        items: list.items.map((i) => {
          if (i.id !== itemId) return i;
          const next = { ...i, ...changes };
          return { ...next, lineTotal: lineTotal(next) };
        }),
      }),
    [],
  );

  const run = useCallback(
    async (optimistic, request, errorMessage) => {
      try {
        await mutate(
          async () => {
            await request();
            return undefined; // força revalidação com os dados reais
          },
          { optimisticData: optimistic, rollbackOnError: true, populateCache: false, revalidate: true },
        );
        globalMutate(OPEN_ITEMS_KEY); // o aviso de "já está noutro mercado" usa este resumo
        // Os preços anotados ficam guardados no servidor: atualiza as comparações de preço.
        globalMutate((key) => typeof key === "string" && key.startsWith("/api/prices"));
        return true;
      } catch (e) {
        toast(e.message || errorMessage, "error");
        return false;
      }
    },
    [mutate, toast, globalMutate],
  );

  const toggle = useCallback(
    (item) =>
      run(
        patchLocal(item.id, { checked: !item.checked }),
        () => api(`/api/items/${item.id}`, { method: "PATCH", body: { checked: !item.checked } }),
        "Não foi possível atualizar o item",
      ),
    [run, patchLocal],
  );

  /** changes: { name, quantity, unit, storeId, unitPrice } — null em storeId/unitPrice remove o valor. */
  const update = useCallback(
    (item, changes) => {
      const body = { ...changes };
      if ("storeId" in changes && changes.storeId === null) {
        delete body.storeId;
        body.clearStore = true;
      }
      if ("unitPrice" in changes && changes.unitPrice === null) {
        delete body.unitPrice;
        body.clearPrice = true;
      }
      return run(
        patchLocal(item.id, changes),
        () => api(`/api/items/${item.id}`, { method: "PATCH", body }),
        "Não foi possível guardar",
      );
    },
    [run, patchLocal],
  );

  const remove = useCallback(
    (item) =>
      run(
        (list) => ({ ...list, items: list.items.filter((i) => i.id !== item.id) }),
        () => api(`/api/items/${item.id}`, { method: "DELETE" }),
        "Não foi possível remover",
      ),
    [run],
  );

  const add = useCallback(
    (draft) => {
      const temp = {
        id: `temp-${Date.now()}`,
        quantity: 1,
        unit: null,
        storeId: null,
        checked: false,
        unitPrice: null,
        lineTotal: null,
        estimatedUnitPrice: null,
        ...draft,
        pending: true,
      };
      return run(
        (list) => ({ ...list, items: [...list.items, temp] }),
        () => api(`/api/lists/${listId}/items`, { method: "POST", body: draft }),
        "Não foi possível adicionar",
      );
    },
    [run, listId],
  );

  const checkout = useCallback(
    async (storeId) => {
      try {
        const trip = await api(`/api/lists/${listId}/checkout`, { method: "POST", body: { storeId } });
        await mutate();
        // O histórico, estatísticas e preços mudaram: invalida essas caches.
        globalMutate((key) => typeof key === "string" && /^\/api\/(trips|stats|prices|lists|items)/.test(key));
        return trip;
      } catch (e) {
        toast(e.message || "Não foi possível finalizar a compra", "error");
        return null;
      }
    },
    [listId, mutate, globalMutate, toast],
  );

  return { toggle, update, remove, add, checkout };
}
