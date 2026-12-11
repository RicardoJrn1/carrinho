"use client";

import { Plus, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useSWRConfig } from "swr";
import StorePicker from "@/components/stores/StorePicker";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { useToast } from "@/components/ui/Toast";
import { OPEN_ITEMS_KEY } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { t } from "@/lib/i18n";
import { findStore } from "@/lib/stores";
import { outbox } from "@/lib/outbox";
import { normalizeName } from "@/lib/text";

const NEW_LIST = "nova";

/**
 * Adicionar um item a partir da página inicial, sem abrir a lista: escolhe-se o mercado e o item
 * vai para a lista desse mercado (ou para uma lista "sem preferência", ou para uma lista nova).
 * lists e openItems já vêm só do grupo aberto (groupId), onde fica também uma lista nova.
 */
export default function QuickAddSheet({ open, onClose, initialName = "", lists = [], stores = [], openItems = [], groupId = null }) {
  const [text, setText] = useState("");
  const [storeId, setStoreId] = useState(null);
  const [listChoice, setListChoice] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();
  const { mutate } = useSWRConfig();

  useEffect(() => {
    if (open) {
      setText(initialName);
      setListChoice(null);
    }
  }, [open, initialName]);

  const store = storeId != null ? findStore(stores, storeId) : null;
  // Listas que podem receber o item: as do mercado escolhido e as "sem preferência" (🛒).
  const candidates = useMemo(() => {
    const ofStore = storeId != null ? lists.filter((l) => l.storeId === storeId) : [];
    const free = lists.filter((l) => l.storeId == null);
    return [...ofStore, ...free];
  }, [lists, storeId]);
  const target = listChoice && (listChoice === NEW_LIST || candidates.some((l) => l.id === listChoice))
    ? listChoice
    : (candidates[0]?.id ?? NEW_LIST);
  const newListName = store ? store.name : "Compras";

  const { quantity, name } = parseItem(text);
  const key = normalizeName(name);
  const alreadyIn = key ? openItems.filter((i) => i.key === key) : [];

  const submit = async (e) => {
    e.preventDefault();
    if (!name) return;
    setBusy(true);
    try {
      let listId = target;
      let listName = lists.find((l) => l.id === target)?.name;
      if (target === NEW_LIST) {
        const created = await api("/api/lists", {
          method: "POST",
          body: { name: newListName, storeId: storeId ?? undefined, groupId: groupId ?? undefined, emoji: "🛒" },
        });
        listId = created.id;
        listName = created.name;
      }
      const result = await outbox.enqueue({
        method: "POST",
        path: `/api/lists/${listId}/items`,
        body: { name, quantity, storeId: storeId ?? undefined },
      });
      if (result.status === "failed") throw result.error;
      mutate("/api/lists");
      mutate(OPEN_ITEMS_KEY);
      mutate(`/api/lists/${listId}`);
      toast(
        result.status === "queued"
          ? t("'{name}' guardado — vai para '{list}' quando houver rede", { name, list: listName })
          : `'${name}' adicionado a '${listName}'`,
        "success",
        { action: { label: "Abrir lista", onClick: () => router.push(`/app/lista/${listId}`) } },
      );
      onClose();
    } catch (err) {
      toast(err.message || "Não foi possível adicionar", "error");
    }
    setBusy(false);
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Adicionar item">
      <form onSubmit={submit} className="space-y-5">
        <Input
          label="Item"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ex.: 2 leite"
          hint={t("Pode pôr a quantidade à frente: '2 leite'")}
          maxLength={120}
          autoComplete="off"
        />

        {alreadyIn.length > 0 && (
          <p className="flex gap-2 rounded-control bg-warning-soft p-3 text-sm text-fg">
            <ThemedIcon emoji="⚠️" icon={TriangleAlert} iconClassName="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <span>
              {t("Já está em {lists}. Pode adicionar na mesma.", {
                lists: alreadyIn
                  .map((i) =>
                    i.checked
                      ? `'${i.listName}' (${findStore(stores, i.storeId).name}, no carrinho)`
                      : `'${i.listName}' (${findStore(stores, i.storeId).name})`,
                  )
                  .join(", "),
              })}
            </span>
          </p>
        )}

        <section>
          <p className="mb-1.5 text-sm font-strong text-fg-2">Mercado</p>
          <StorePicker stores={stores} value={storeId} onChange={setStoreId} />
        </section>

        <section>
          <p className="mb-1.5 text-sm font-strong text-fg-2">Vai para a lista</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Lista">
            {candidates.map((l) => (
              <Choice key={l.id} selected={target === l.id} onClick={() => setListChoice(l.id)}>
                {l.name}
                {l.storeId == null && <span className="font-normal opacity-70"> · sem preferência</span>}
              </Choice>
            ))}
            <Choice selected={target === NEW_LIST} onClick={() => setListChoice(NEW_LIST)}>
              <Plus className="h-3.5 w-3.5" /> {`Nova lista '${newListName}'`}
            </Choice>
          </div>
        </section>

        <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!name}>
          Adicionar{store ? ` no ${store.name}` : ""}
        </Button>
      </form>
    </BottomSheet>
  );
}

function Choice({ selected, onClick, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`flex h-9 items-center gap-1 rounded-full px-3.5 text-sm font-strong transition-colors
        ${selected ? "bg-primary text-on-primary" : "border border-line bg-surface text-fg-2 hover:bg-soft"}`}
    >
      {children}
    </button>
  );
}

/** "2 leite" → { quantity: 2, name: "leite" } */
function parseItem(raw) {
  const value = raw.trim();
  const match = value.match(/^(\d+(?:[.,]\d+)?)\s*x?\s+(.+)$/i);
  if (match) return { quantity: Number(match[1].replace(",", ".")), name: match[2].trim() };
  return { quantity: 1, name: value };
}
