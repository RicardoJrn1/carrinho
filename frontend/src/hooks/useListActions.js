"use client";

import { useCallback } from "react";
import { useSWRConfig } from "swr";
import { api, isRetryable } from "@/lib/api";
import { outbox } from "@/lib/outbox";
import { lineTotal } from "@/lib/totals";
import { useToast } from "@/components/ui/Toast";
import { OPEN_ITEMS_KEY } from "@/hooks/useApi";

let tempSeq = 0;
/** Id provisório de um item ainda não criado no servidor (só dígitos depois de "temp-"; ver lib/outbox.js). */
const newTempId = () => `temp-${Date.now()}${String(++tempSeq % 1000).padStart(3, "0")}`;

/**
 * Ações sobre os itens de uma lista, com atualização otimista:
 * o ecrã muda na hora e a alteração vai para a fila (lib/outbox.js), que a envia ao servidor.
 * Sem rede, fica guardada no dispositivo e é enviada quando a ligação voltar.
 * Se o servidor recusar, o ecrã volta ao estado real e aparece o erro.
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

  /**
   * optimistic(list) → lista como deve ficar; ops: uma ou mais alterações para a fila.
   * Devolve true se ficou feito (ou guardado para enviar), false se o servidor recusou.
   */
  const run = useCallback(
    async (optimistic, ops, errorMessage) => {
      // 1) Muda já o ecrã (e a cópia guardada no dispositivo).
      await mutate((current) => (current ? optimistic(current) : current), { revalidate: false });
      // 2) Envia (ou guarda na fila, sem rede).
      const results = await Promise.all([].concat(ops).map((op) => outbox.enqueue(op)));
      const failed = results.find((r) => r.status === "failed");
      if (failed) {
        toast(failed.error?.message || errorMessage, "error");
        mutate(); // volta ao estado real do servidor
        return false;
      }
      if (results.every((r) => r.status === "done")) {
        mutate();
        globalMutate(OPEN_ITEMS_KEY); // o aviso de "já está noutro mercado" usa este resumo
        // Os preços anotados ficam guardados no servidor: atualiza as comparações de preço.
        globalMutate((key) => typeof key === "string" && key.startsWith("/api/prices"));
      }
      return true;
    },
    [mutate, toast, globalMutate],
  );

  const toggle = useCallback(
    (item) =>
      run(
        patchLocal(item.id, { checked: !item.checked }),
        { method: "PATCH", path: `/api/items/${item.id}`, body: { checked: !item.checked } },
        "Não foi possível atualizar o item",
      ),
    [run, patchLocal],
  );

  /** changes: { name, quantity, unit, storeId, unitPrice, packSize, packUnit, category, storeBrand } — null remove o valor. */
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
      if ("packSize" in changes && changes.packSize === null) {
        delete body.packSize;
        delete body.packUnit;
        body.clearPack = true;
      }
      if ("category" in changes && changes.category === null) {
        delete body.category;
        body.clearCategory = true; // volta à secção automática (pelo nome)
      }
      return run(
        patchLocal(item.id, changes),
        { method: "PATCH", path: `/api/items/${item.id}`, body },
        "Não foi possível guardar",
      );
    },
    [run, patchLocal],
  );

  const remove = useCallback(
    (item) =>
      run(
        (list) => ({ ...list, items: list.items.filter((i) => i.id !== item.id) }),
        { method: "DELETE", path: `/api/items/${item.id}` },
        "Não foi possível remover",
      ),
    [run],
  );

  /** draft: { name, quantity, unit, storeId, unitPrice?, packSize?, packUnit? }; checked = já riscado. */
  const add = useCallback(
    (draft, { checked = false } = {}) => {
      const tempId = newTempId();
      const temp = {
        id: tempId,
        quantity: 1,
        unit: null,
        storeId: null,
        checked,
        unitPrice: null,
        estimatedUnitPrice: null,
        ...draft,
        pending: true,
      };
      temp.lineTotal = lineTotal(temp);
      const ops = [{ method: "POST", path: `/api/lists/${listId}/items`, body: draft, tempId }];
      if (checked) ops.push({ method: "PATCH", path: `/api/items/${tempId}`, body: { checked: true } });
      return run((list) => ({ ...list, items: [...list.items, temp] }), ops, "Não foi possível adicionar");
    },
    [run, listId],
  );

  /** Volta a pôr um item apagado (botão "Desfazer"), com o mesmo preço e já riscado se estava. */
  const restore = useCallback(
    (item) =>
      add(
        {
          name: item.name,
          quantity: Number(item.quantity) || 1,
          unit: item.unit || undefined,
          storeId: item.storeId ?? null,
          unitPrice: item.unitPrice ?? undefined,
          packSize: item.packSize ?? undefined,
          packUnit: item.packUnit ?? undefined,
        },
        { checked: item.checked },
      ),
    [add],
  );

  /**
   * Item "sem preferência" comprado neste mercado (tocar no círculo dele numa lista de mercado):
   *  - se é desta lista, passa para este mercado e fica riscado;
   *  - se é de outra lista, passa para esta lista (com este mercado), riscado — assim entra nesta compra.
   * Devolve o item como fica (para abrir os detalhes).
   */
  const takeHere = useCallback(
    (item, storeId) => {
      if (String(item.listId) === String(listId)) {
        update(item, { storeId, checked: true });
        return { ...item, storeId, checked: true };
      }
      const moved = {
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: item.unitPrice ?? null,
        category: item.category ?? null,
        storeBrand: Boolean(item.storeBrand),
        estimatedUnitPrice: null,
        storeId,
        checked: true,
      };
      moved.lineTotal = lineTotal(moved);
      // Sai já do resumo (deixa de aparecer como "sem preferência" nas outras listas).
      globalMutate(
        OPEN_ITEMS_KEY,
        (open) => open?.map((i) => (i.id === item.id ? { ...i, listId: Number(listId), storeId, checked: true } : i)),
        { revalidate: false },
      );
      run(
        (list) => ({ ...list, items: [...list.items.filter((i) => i.id !== item.id), moved] }),
        { method: "PATCH", path: `/api/items/${item.id}`, body: { listId: Number(listId), storeId, checked: true } },
        "Não foi possível passar o item para esta lista",
      ).then(() => globalMutate(`/api/lists/${item.listId}`));
      return moved;
    },
    [listId, update, run, globalMutate],
  );

  /** Finalizar precisa do servidor (cria a compra no histórico): primeiro envia o que estiver na fila. */
  const checkout = useCallback(
    async (storeId) => {
      await outbox.flush();
      if (outbox.pendingCount() > 0) {
        toast("Sem rede: os riscos ficam guardados. Finalize quando voltar a ter ligação.", "error");
        return null;
      }
      try {
        const trip = await api(`/api/lists/${listId}/checkout`, { method: "POST", body: { storeId } });
        await mutate();
        // O histórico, estatísticas e preços mudaram: invalida essas caches.
        globalMutate((key) => typeof key === "string" && /^\/api\/(trips|stats|prices|lists|items)/.test(key));
        return trip;
      } catch (e) {
        toast(
          isRetryable(e) ? "Sem ligação ao servidor. Tente finalizar daqui a pouco." : e.message || "Não foi possível finalizar a compra",
          "error",
        );
        return null;
      }
    },
    [listId, mutate, globalMutate, toast],
  );

  /** Desfaz uma compra acabada de finalizar: os itens voltam riscados para esta lista. */
  const undoCheckout = useCallback(
    async (tripId) => {
      try {
        await api(`/api/trips/${tripId}/undo`, { method: "POST", body: { listId: Number(listId) } });
        await mutate();
        globalMutate((key) => typeof key === "string" && /^\/api\/(trips|stats|lists|items)/.test(key));
        return true;
      } catch (e) {
        toast(e.message || "Não foi possível desfazer", "error");
        return false;
      }
    },
    [listId, mutate, globalMutate, toast],
  );

  return { toggle, update, remove, add, restore, takeHere, checkout, undoCheckout };
}
