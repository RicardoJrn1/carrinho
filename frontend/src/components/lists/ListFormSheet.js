"use client";

import { motion } from "framer-motion";
import { Bookmark, Info, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import StoreBadge from "@/components/stores/StoreBadge";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { useSavedLists, useStores } from "@/hooks/useApi";
import { formatShortDate } from "@/lib/format";

/**
 * Criar ou editar uma lista: nome + ícone.
 * Ícone = mercado da lista:
 *  - um mercado → lista só desse mercado (todos os itens vão para ele);
 *  - "Sem preferência" (🛒) → cada item pode ir para um mercado diferente.
 * Ao criar, se houver uma lista base guardada para o mercado escolhido, pergunta se quer começar com ela.
 * onSubmit recebe { name, storeId, savedListId } — storeId null = sem preferência.
 */
export default function ListFormSheet({ open, onClose, initial, title = "Nova lista", submitLabel = "Criar lista", onSubmit }) {
  const { data: stores = [] } = useStores();
  const [name, setName] = useState("");
  const [storeId, setStoreId] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data: savedLists = [] } = useSavedLists();
  const [useSaved, setUseSaved] = useState(true);

  // Lista base guardada para o mercado escolhido (só ao criar uma lista nova).
  const saved = !initial ? savedLists.find((s) => (s.storeId ?? null) === storeId) : null;
  useEffect(() => setUseSaved(true), [storeId]);

  useEffect(() => {
    if (open) {
      setName(initial?.name || "");
      setStoreId(initial?.storeId ?? null);
    }
  }, [open, initial]);

  // Ao editar uma lista existente e escolher outro mercado, os itens mudam todos de mercado.
  const movesItems = Boolean(initial) && storeId !== null && storeId !== (initial?.storeId ?? null);

  const pick = (store) => {
    const previous = stores.find((s) => s.id === storeId);
    const current = name.trim();
    // O nome acompanha o mercado enquanto for o sugerido (vazio ou igual ao nome do mercado anterior).
    // Se a pessoa escreveu um nome seu, não mexe.
    const followsStore = !current || (previous && current.toLowerCase() === previous.name.toLowerCase());
    setStoreId(store?.id ?? null);
    if (followsStore) {
      if (store) setName(store.name);
      else if (!initial) setName(""); // "Sem preferência" numa lista nova: volta ao campo vazio
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    const ok = await onSubmit({ name: name.trim(), storeId, savedListId: saved && useSaved ? saved.id : null });
    setBusy(false);
    if (ok !== false) onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <form onSubmit={submit} className="space-y-5">
        <Input
          label="Nome"
          placeholder="Ex.: Compras da semana"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          autoFocus
        />
        <div>
          <p className="text-sm font-strong text-fg-2">Mercado</p>
          <p className="mb-2 text-xs font-meta text-fg-3">
            Escolha um mercado para uma lista só dele, ou «Sem preferência» para separar os itens por vários mercados.
          </p>
          <div className="grid grid-cols-4 gap-2">
            <IconOption selected={storeId === null} onClick={() => pick(null)} label="Sem preferência">
              <span className="flex h-12 w-12 items-center justify-center rounded-tile bg-tile text-2xl">
                <ThemedIcon emoji="🛒" icon={ShoppingCart} iconClassName="h-5 w-5 text-fg-2" />
              </span>
            </IconOption>
            {stores.map((store) => (
              <IconOption key={store.id} selected={storeId === store.id} onClick={() => pick(store)} label={store.name}>
                <StoreBadge store={store} size={48} shape="square" />
              </IconOption>
            ))}
          </div>
        </div>
        {saved && (
          <section className="rounded-control border border-line bg-surface p-3">
            <p className="flex items-center gap-2 text-sm font-strong">
              <Bookmark className="h-4 w-4 shrink-0" /> Usar a última lista guardada?
            </p>
            <p className="mt-0.5 text-xs text-fg-3">
              «{saved.name}» · {saved.itemCount} {saved.itemCount === 1 ? "item" : "itens"} · guardada a{" "}
              {formatShortDate(saved.savedAt)}
            </p>
            <p className="mt-1.5 line-clamp-2 text-sm text-fg-2">
              {saved.items
                .slice(0, 4)
                .map((i) => i.name)
                .join(", ")}
              {saved.itemCount > 4 && ` e mais ${saved.itemCount - 4}`}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-1 rounded-control bg-soft p-1" role="radiogroup" aria-label="Usar lista guardada">
              {[
                { value: true, label: "Sim, usar" },
                { value: false, label: "Começar vazia" },
              ].map((o) => (
                <button
                  key={String(o.value)}
                  type="button"
                  role="radio"
                  aria-checked={useSaved === o.value}
                  onClick={() => setUseSaved(o.value)}
                  className={`h-9 rounded-control text-sm font-strong transition-colors
                    ${useSaved === o.value ? "bg-surface text-fg shadow-soft" : "text-fg-3 hover:text-fg-2"}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </section>
        )}
        {movesItems && (
          <p className="flex gap-2 rounded-control bg-highlight p-3 text-sm font-meta text-fg-2">
            <ThemedIcon emoji="💡" icon={Info} iconClassName="mt-0.5 h-4 w-4 shrink-0" />
            <span>Todos os itens desta lista passam para o {stores.find((s) => s.id === storeId)?.name}.</span>
          </p>
        )}
        <Button type="submit" className="w-full" size="lg" loading={busy} disabled={!name.trim()}>
          {submitLabel}
        </Button>
      </form>
    </BottomSheet>
  );
}

function IconOption({ selected, onClick, label, children }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      aria-pressed={selected}
      aria-label={label}
      className={`flex flex-col items-center gap-1 rounded-control px-1 pt-2 pb-1.5 transition-colors
        ${selected ? "bg-selected ring-2 ring-focus" : "bg-soft hover:bg-subtle"}`}
    >
      {children}
      <span className="line-clamp-2 w-full text-center text-[11px] leading-tight font-strong text-fg-2">{label}</span>
    </motion.button>
  );
}
