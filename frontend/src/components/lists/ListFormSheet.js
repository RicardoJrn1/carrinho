"use client";

import { motion } from "framer-motion";
import { Bookmark, Info, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import StoreBadge from "@/components/stores/StoreBadge";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { usePriceSettings, useSavedLists, useStores } from "@/hooks/useApi";
import { capitalize, joinNames } from "@/lib/format";

/**
 * Criar ou editar uma lista: nome, ícone e preços.
 * Ícone = mercado da lista:
 *  - um mercado → lista só desse mercado (todos os itens vão para ele);
 *  - "Sem preferência" (🛒) → cada item pode ir para um mercado diferente.
 * Ao criar, pode começar com os itens de um grupo (lista base guardada); sugere o do mesmo mercado.
 * Preços: "ESTIMATED" (preços estimados, de todos) ou "OWN" (os da casa).
 * onSubmit recebe { name, storeId, savedListId, priceMode } — storeId null = sem preferência.
 */
export default function ListFormSheet({ open, onClose, initial, title = "Nova lista", submitLabel = "Criar lista", onSubmit }) {
  const { data: stores = [] } = useStores();
  const [name, setName] = useState("");
  const [storeId, setStoreId] = useState(null);
  const [priceMode, setPriceMode] = useState("ESTIMATED");
  const [busy, setBusy] = useState(false);
  const { data: groups = [] } = useSavedLists();
  const { data: priceSettings } = usePriceSettings();
  // Grupo com que a lista começa: undefined = o sugerido (o último guardado do mesmo mercado), null = vazia.
  const [groupChoice, setGroupChoice] = useState(undefined);

  const usable = !initial ? groups.filter((g) => g.itemCount > 0) : [];
  const suggested = [...usable]
    .filter((g) => (g.storeId ?? null) === storeId)
    .sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)))[0];
  const groupId = groupChoice !== undefined ? groupChoice : (suggested?.id ?? null);
  const group = usable.find((g) => g.id === groupId) ?? null;
  useEffect(() => setGroupChoice(undefined), [storeId]);

  useEffect(() => {
    if (open) {
      setName(initial?.name || "");
      setStoreId(initial?.storeId ?? null);
      setPriceMode(initial?.priceMode ?? "ESTIMATED");
      setGroupChoice(undefined);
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
    const ok = await onSubmit({ name: name.trim(), storeId, savedListId: group?.id ?? null, priceMode });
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
        {usable.length > 0 && (
          <section>
            <p className="text-sm font-strong text-fg-2">Começar com</p>
            <p className="mb-2 text-xs font-meta text-fg-3">Os itens de um grupo guardado, ou uma lista vazia.</p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Começar com">
              <Chip selected={groupId === null} onClick={() => setGroupChoice(null)}>
                Lista vazia
              </Chip>
              {usable.map((g) => (
                <Chip key={g.id} selected={groupId === g.id} onClick={() => setGroupChoice(g.id)}>
                  <Bookmark className="h-3.5 w-3.5 shrink-0" />
                  {g.name}
                  <span className="font-meta text-fg-3">· {g.itemCount}</span>
                </Chip>
              ))}
            </div>
            {group && (
              <p className="mt-2 line-clamp-2 text-sm text-fg-2">
                {group.items
                  .slice(0, 5)
                  .map((i) => i.name)
                  .join(", ")}
                {group.itemCount > 5 && ` e mais ${group.itemCount - 5}`}
              </p>
            )}
          </section>
        )}
        <section>
          <p className="mb-2 text-sm font-strong text-fg-2">Preços</p>
          <div className="grid grid-cols-2 gap-1 rounded-control bg-soft p-1" role="radiogroup" aria-label="Preços">
            {[
              { value: "ESTIMATED", label: "Estimados" },
              { value: "OWN", label: "Os nossos" },
            ].map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={priceMode === o.value}
                onClick={() => setPriceMode(o.value)}
                className={`h-9 rounded-control text-sm font-strong transition-colors
                  ${priceMode === o.value ? "bg-surface text-fg shadow-soft" : "text-fg-3 hover:text-fg-2"}`}
              >
                {o.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-fg-3">{priceModeHint(priceMode, priceSettings)}</p>
        </section>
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

/** Explica de onde vêm os preços da lista e o que acontece aos que se anotam. */
export function priceModeHint(mode, settings) {
  const who = settings?.managers?.length ? joinNames(settings.managers.map(capitalize)) : "quem gere os preços";
  if (mode === "OWN") {
    return "Os preços que anotar ficam guardados para a vossa casa. Onde ainda não houver, usa o preço estimado.";
  }
  return settings?.manager
    ? "Preços iguais para todos. Os que anotar atualizam os preços estimados de toda a gente."
    : `Preços iguais para todos, atualizados por ${who}. Os que anotar ficam só nesta lista.`;
}

function Chip({ selected, onClick, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-strong transition-colors
        ${selected ? "border-focus bg-selected text-fg" : "border-line bg-surface text-fg-2 hover:bg-soft"}`}
    >
      {children}
    </button>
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
