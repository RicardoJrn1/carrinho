"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import StoreBadge from "@/components/stores/StoreBadge";
import { searchCatalog } from "@/lib/catalog";
import { formatQuantity } from "@/lib/format";
import { t } from "@/lib/i18n";
import { findStore } from "@/lib/stores";
import { normalizeName } from "@/lib/text";

const MAX_RESULTS = 8;

/** Endereço que abre a lista do item já nele (a lista desliza até ao item e destaca-o). */
const itemHref = (item) => `/app/lista/${item.listId}?item=${encodeURIComponent(item.id)}`;

/**
 * "Procurar ou adicionar item" na página inicial (só as listas do grupo aberto):
 *  - mostra se o item já está numa lista, em que mercado e se já está no carrinho; tocar leva logo ao item;
 *  - Enter: se o item já está numa lista, vai para ele; senão, adiciona;
 *  - "Adicionar" abre o painel para o pôr diretamente num mercado (onAdd(nome)).
 */
export default function ItemSearch({ openItems = [], stores = [], onAdd }) {
  const [text, setText] = useState("");
  const router = useRouter();
  const query = normalizeName(text);

  const matches = useMemo(() => {
    if (!query) return [];
    const terms = query.split(" ");
    return openItems
      .filter((i) => {
        const words = i.key.split(" ");
        return terms.every((term) => words.some((w) => w.startsWith(term)));
      })
      .sort((a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name, "pt"))
      .slice(0, MAX_RESULTS);
  }, [openItems, query]);

  // Sugestões do catálogo que ainda não estão nas listas (para adicionar com um toque).
  const suggestions = useMemo(() => {
    if (query.length < 2) return [];
    const inLists = new Set(openItems.map((i) => i.key));
    return searchCatalog(text, 6).filter((c) => !inLists.has(c.key) && c.key !== query).slice(0, 4);
  }, [openItems, query, text]);

  const add = (name) => {
    onAdd(name);
    setText("");
  };

  return (
    <div className="mb-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          // O mesmo item já está numa lista (por comprar primeiro): vai logo para ele.
          const same = matches.find((i) => i.key === query);
          if (same) router.push(itemHref(same));
          else add(text.trim());
        }}
        className="flex items-center gap-2 rounded-card bg-surface p-1.5 pl-4 shadow-soft ring-1 cartoon:ring-2 ring-line focus-within:ring-focus"
      >
        <Search className="h-5 w-5 shrink-0 text-fg-3" aria-hidden />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("Procurar ou adicionar…")}
          aria-label={t("Procurar ou adicionar item")}
          className="h-11 min-w-0 flex-1 bg-transparent text-base font-meta outline-none placeholder:font-normal placeholder:text-fg-3"
          enterKeyHint="go"
          autoComplete="off"
        />
        {text && (
          <button type="button" onClick={() => setText("")} aria-label="Limpar" className="p-1 text-fg-3">
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => add(text.trim())}
          className="flex h-11 shrink-0 items-center gap-1 rounded-control bg-primary px-3.5 text-sm font-strong text-on-primary"
          aria-label={text.trim() ? `Adicionar ${text.trim()}` : "Adicionar item"}
        >
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          Adicionar
        </button>
      </form>

      <AnimatePresence>
        {query && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mt-2 overflow-hidden rounded-card bg-surface shadow-soft ring-1 ring-line"
          >
            <p className="px-4 pt-3 pb-1 text-xs font-strong tracking-wide text-fg-3 uppercase">{t("Nas vossas listas")}</p>
            {matches.length === 0 ? (
              <p className="px-4 pb-3 text-sm text-fg-2">Ainda não está em nenhuma lista.</p>
            ) : (
              <ul className="divide-y divide-line">
                {matches.map((i) => {
                  const store = findStore(stores, i.storeId);
                  const qty = Number(i.quantity) || 1;
                  return (
                    <li key={i.id}>
                      <Link href={itemHref(i)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-soft">
                        <StoreBadge store={store} size={30} />
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate font-strong ${i.checked ? "text-fg-3 line-through" : ""}`}>
                            {qty !== 1 || i.unit ? `${formatQuantity(qty)} ${i.unit || "un"} · ` : ""}
                            {i.name}
                          </span>
                          <span className="block truncate text-xs text-fg-3">
                            {`${store.name} · lista '${i.listName}'`}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-strong ${
                            i.checked ? "bg-accent-soft text-accent" : "bg-soft text-fg-2"
                          }`}
                        >
                          {i.checked ? "no carrinho" : t("por comprar")}
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-fg-3" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="flex flex-wrap gap-2 border-t border-line px-4 py-3">
              <button
                type="button"
                onClick={() => add(text.trim())}
                className="flex h-9 items-center gap-1 rounded-full bg-primary px-3.5 text-sm font-strong text-on-primary"
              >
                <Plus className="h-3.5 w-3.5" /> {`Adicionar '${text.trim()}'`}
              </button>
              {suggestions.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => add(c.name)}
                  className="flex h-9 items-center gap-1 rounded-full border border-line bg-surface px-3 text-sm font-meta text-fg-2 hover:bg-soft"
                >
                  <Plus className="h-3.5 w-3.5 text-fg-3" /> {c.name}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
