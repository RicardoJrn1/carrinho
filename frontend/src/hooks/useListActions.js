"use client";

import { useCallback } from "react";
import { useSWRConfig } from "swr";
import { api, isRetryable } from "@/lib/api";
import { t } from "@/lib/i18n";
import { outbox } from "@/lib/outbox";
import { normalizeName } from "@/lib/text";
import { lineTotal } from "@/lib/totals";
import { useToast } from "@/components/ui/Toast";
import { OPEN_ITEMS_KEY } from "@/hooks/useApi";

let tempSeq = 0;
/** Id provisório de um item ainda não criado no servidor (só dígitos depois de "temp-"; ver lib/outbox.js). */
const newTempId = () => `temp-${Date.now()}${String(++tempSeq % 1000).padStart(3, "0")}`;

/** O mesmo item, mesmo que um tenha o id provisório e o outro o real. */
const sameItem = (a, b) => a === b || outbox.resolveId(a) === outbox.resolveId(b);

/** Campos do resumo de itens abertos (página inicial) que mudam com uma alteração ao item. */
const OPEN_FIELDS = ["name", "quantity", "unit", "storeId", "checked", "unitPrice", "category", "storeBrand", "listId", "listName", "priority"];

/**
 * Ações sobre os itens de uma lista, com atualização otimista:
 * o ecrã muda na hora e a alteração vai para a fila (lib/outbox.js), que a envia ao servidor.
 * Sem rede, fica guardada no dispositivo e é enviada quando a ligação voltar.
 * Se o servidor recusar, o ecrã volta ao estado real e aparece o erro.
 *
 * moveTargetFor(item) (opcional): numa lista "sem preferência", a lista para onde o item passa depois da
 * alteração ({ id, name }) — o servidor faz o mesmo (item comprado num mercado vai para a lista desse mercado).
 * onMoved(item, target): avisa quando isso acontece.
 */
export function useListActions(listId, mutate, { moveTargetFor, onMoved } = {}) {
  const toast = useToast();
  const { mutate: globalMutate } = useSWRConfig();

  const patchLocal = useCallback(
    (itemId, changes) =>
      (list) => ({
        ...list,
        items: list.items.map((i) => {
          if (!sameItem(i.id, itemId)) return i;
          const next = { ...i, ...changes };
          return { ...next, lineTotal: lineTotal(next) };
        }),
      }),
    [],
  );

  /** Muda já o resumo de itens abertos (o total "No carrinho agora" da página inicial usa-o). */
  const patchOpen = useCallback(
    (itemId, changes) =>
      globalMutate(
        OPEN_ITEMS_KEY,
        (open) =>
          open?.flatMap((i) => {
            if (!sameItem(i.id, itemId)) return [i];
            if (changes === null) return []; // apagado
            const next = { ...i };
            for (const field of OPEN_FIELDS) if (field in changes) next[field] = changes[field];
            if ("name" in changes) next.key = normalizeName(changes.name);
            return [{ ...next, lineTotal: lineTotal(next) }];
          }),
        { revalidate: false },
      ),
    [globalMutate],
  );

  /**
   * optimistic(list) → lista como deve ficar; ops: uma ou mais alterações para a fila.
   * Devolve { ok, results }: ok = ficou feito (ou guardado para enviar); false se o servidor recusou.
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
        globalMutate(OPEN_ITEMS_KEY);
        return { ok: false, results };
      }
      if (results.every((r) => r.status === "done")) {
        mutate();
        globalMutate(OPEN_ITEMS_KEY); // aviso de "já está noutro mercado" e total da página inicial
        // Os preços anotados ficam guardados no servidor: atualiza as comparações de preço.
        globalMutate((key) => typeof key === "string" && key.startsWith("/api/prices"));
      }
      return { ok: true, results };
    },
    [mutate, toast, globalMutate],
  );

  /**
   * Alteração a um item existente. Se, com ela, o item passa para a lista de um mercado
   * (ex.: riscado com o mercado escolhido numa lista "sem preferência"), sai já desta lista.
   */
  const change = useCallback(
    async (item, changes, body, errorMessage) => {
      const next = { ...item, ...changes };
      const target = moveTargetFor?.(next) ?? null;
      if (target) {
        patchOpen(item.id, { ...changes, listId: target.id, listName: target.name });
        onMoved?.(next, target);
      } else {
        patchOpen(item.id, changes);
      }
      const { ok } = await run(
        target ? (list) => ({ ...list, items: list.items.filter((i) => !sameItem(i.id, item.id)) }) : patchLocal(item.id, changes),
        { method: "PATCH", path: `/api/items/${item.id}`, body },
        errorMessage,
      );
      if (target) globalMutate(`/api/lists/${target.id}`);
      return ok;
    },
    [moveTargetFor, onMoved, patchOpen, run, patchLocal, globalMutate],
  );

  const toggle = useCallback(
    (item) => change(item, { checked: !item.checked }, { checked: !item.checked }, "Não foi possível atualizar o item"),
    [change],
  );

  /** Prioritário (⭐): essencial nesta compra — fica no topo da secção. */
  const togglePriority = useCallback(
    (item) => change(item, { priority: !item.priority }, { priority: !item.priority }, "Não foi possível atualizar o item"),
    [change],
  );

  /** Prioridade de um item de OUTRA lista mostrado nesta (ex.: um "sem preferência" da lista geral). */
  const togglePriorityElsewhere = useCallback(
    async (item) => {
      const priority = !item.priority;
      patchOpen(item.id, { priority });
      const result = await outbox.enqueue({ method: "PATCH", path: `/api/items/${item.id}`, body: { priority } });
      if (result.status === "failed") toast(result.error?.message || "Não foi possível atualizar o item", "error");
      if (result.status !== "queued") globalMutate(OPEN_ITEMS_KEY);
      globalMutate(`/api/lists/${item.listId}`);
    },
    [patchOpen, toast, globalMutate],
  );

  /** changes: { name, quantity, unit, storeId, unitPrice, packSize, packUnit, category, storeBrand, checked } — null remove o valor. */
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
      return change(item, changes, body, t("Não foi possível guardar"));
    },
    [change],
  );

  const remove = useCallback(
    async (item) => {
      patchOpen(item.id, null);
      const { ok } = await run(
        (list) => ({ ...list, items: list.items.filter((i) => !sameItem(i.id, item.id)) }),
        { method: "DELETE", path: `/api/items/${item.id}` },
        "Não foi possível remover",
      );
      return ok;
    },
    [run, patchOpen],
  );

  /**
   * Apaga um item de OUTRA lista, mostrado nesta (ex.: um "sem preferência" da lista geral, na lista do
   * Pingo Doce). Sai já do resumo de itens abertos; a lista dele atualiza-se a seguir.
   */
  const removeElsewhere = useCallback(
    async (item) => {
      patchOpen(item.id, null);
      const result = await outbox.enqueue({ method: "DELETE", path: `/api/items/${item.id}` });
      if (result.status === "failed") {
        toast(result.error?.message || "Não foi possível remover", "error");
        globalMutate(OPEN_ITEMS_KEY);
        return false;
      }
      if (result.status === "done") globalMutate(OPEN_ITEMS_KEY);
      globalMutate(`/api/lists/${item.listId}`);
      return true;
    },
    [patchOpen, toast, globalMutate],
  );

  /** "Desfazer" de removeElsewhere: o item volta à lista de onde era. */
  const restoreElsewhere = useCallback(
    async (item) => {
      const result = await outbox.enqueue({
        method: "POST",
        path: `/api/lists/${item.listId}/items`,
        body: {
          name: item.name,
          quantity: Number(item.quantity) || 1,
          unit: item.unit || undefined,
          storeId: item.storeId ?? null,
          unitPrice: item.unitPrice ?? undefined,
          category: item.category ?? undefined,
          storeBrand: item.storeBrand || undefined,
          priority: item.priority || undefined,
        },
      });
      if (result.status === "failed") toast(result.error?.message || t("Não foi possível guardar"), "error");
      globalMutate(OPEN_ITEMS_KEY);
      globalMutate(`/api/lists/${item.listId}`);
    },
    [toast, globalMutate],
  );

  /**
   * draft: { name, quantity, unit, storeId, unitPrice?, packSize?, packUnit? }; checked = já riscado.
   * Devolve { temp, created }: o item provisório (já no ecrã) e uma promessa com o item como o servidor
   * o criou (com o preço guardado do mercado, se houver) — ou o provisório, sem rede; null se foi recusado.
   */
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
      const created = run((list) => ({ ...list, items: [...list.items, temp] }), ops, "Não foi possível adicionar").then(
        ({ ok, results }) => {
          if (!ok) return null;
          const data = results[0]?.status === "done" ? results[0].data : null;
          return data ? { ...data, checked: checked || data.checked } : temp;
        },
      );
      return { temp, created };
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
          priority: item.priority || undefined,
        },
        { checked: item.checked },
      ).created,
    [add],
  );

  /**
   * Item "sem preferência" comprado neste mercado (tocar no círculo dele numa lista de mercado):
   *  - se é desta lista, passa para este mercado e fica riscado;
   *  - se é de outra lista, passa para esta lista (com este mercado), riscado — assim entra nesta compra.
   */
  const takeHere = useCallback(
    (item, storeId) => {
      if (String(item.listId) === String(listId)) {
        update(item, { storeId, checked: true });
        return;
      }
      const moved = {
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: item.unitPrice ?? null,
        category: item.category ?? null,
        storeBrand: Boolean(item.storeBrand),
        priority: Boolean(item.priority),
        estimatedUnitPrice: null,
        storeId,
        checked: true,
      };
      moved.lineTotal = lineTotal(moved);
      // Sai já do resumo (deixa de aparecer como "sem preferência" nas outras listas).
      patchOpen(item.id, { listId: Number(listId), storeId, checked: true });
      run(
        (list) => ({ ...list, items: [...list.items.filter((i) => i.id !== item.id), moved] }),
        { method: "PATCH", path: `/api/items/${item.id}`, body: { listId: Number(listId), storeId, checked: true } },
        "Não foi possível passar o item para esta lista",
      ).then(() => globalMutate(`/api/lists/${item.listId}`));
    },
    [listId, update, run, patchOpen, globalMutate],
  );

  /**
   * Finalizar precisa do servidor (cria a compra no histórico): primeiro envia o que estiver na fila.
   * extra: { amount, donation } — valor das compras corrigido (pelo talão) e doação na caixa.
   */
  const checkout = useCallback(
    async (storeId, extra = {}) => {
      await outbox.flush();
      if (outbox.pendingCount() > 0) {
        toast(t("Sem rede: os riscos ficam guardados. Finalize quando voltar a ter ligação."), "error");
        return null;
      }
      try {
        const trip = await api(`/api/lists/${listId}/checkout`, { method: "POST", body: { storeId, ...extra } });
        await mutate();
        // O histórico, estatísticas e preços mudaram: invalida essas caches.
        globalMutate((key) => typeof key === "string" && /^\/api\/(trips|stats|prices|lists|items)/.test(key));
        return trip;
      } catch (e) {
        toast(
          isRetryable(e)
            ? t("Sem ligação ao servidor. Tente finalizar daqui a pouco.")
            : e.message || "Não foi possível finalizar a compra",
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

  return {
    toggle,
    togglePriority,
    togglePriorityElsewhere,
    update,
    remove,
    add,
    restore,
    removeElsewhere,
    restoreElsewhere,
    takeHere,
    checkout,
    undoCheckout,
  };
}
