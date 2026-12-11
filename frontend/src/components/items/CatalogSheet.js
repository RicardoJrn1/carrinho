"use client";

import { Check, Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import StoreBadge from "@/components/stores/StoreBadge";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { CATALOG, categoryItems, searchCatalog } from "@/lib/catalog";
import { t } from "@/lib/i18n";
import { normalizeName } from "@/lib/text";

/**
 * Catálogo de itens comuns: toca-se para adicionar, sem escrever.
 *  - store:   mercado onde os itens vão ser adicionados (mostrado no topo)
 *  - inList:  Set com os nomes normalizados que já estão na lista (aparecem com ✓)
 *  - onAdd(name): adiciona o item; devolve true/false (false = cancelou o aviso de repetido)
 */
export default function CatalogSheet({ open, onClose, store, inList, onAdd }) {
  const [category, setCategory] = useState(CATALOG[0].id);
  const [query, setQuery] = useState("");
  const [added, setAdded] = useState(0);

  // Cada abertura começa sem pesquisa e com o contador a zero (a categoria fica a última usada).
  useEffect(() => {
    if (open) {
      setQuery("");
      setAdded(0);
    }
  }, [open]);

  const items = useMemo(() => (query.trim() ? searchCatalog(query) : categoryItems(category)), [query, category]);

  const add = async (name) => {
    const ok = await onAdd(name);
    if (ok !== false) setAdded((n) => n + 1);
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Essenciais">
      <p className="-mt-1 mb-3 flex items-center gap-1.5 text-sm text-fg-2">
        Toque para adicionar
        {store && (
          <>
            {" "}no
            <StoreBadge store={store} size={18} />
            <span className="font-strong text-fg">{store.name}</span>
          </>
        )}
      </p>

      <label className="flex h-11 items-center gap-2 rounded-control border border-line bg-soft px-3 focus-within:border-focus">
        <Search className="h-4 w-4 shrink-0 text-fg-3" aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("Procurar (ex.: feijão, massa…)")}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-fg-3"
          aria-label={t("Procurar no catálogo")}
          enterKeyHint="search"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label={t("Limpar pesquisa")} className="text-fg-3">
            <X className="h-4 w-4" />
          </button>
        )}
      </label>

      {!query.trim() && (
        <div className="sticky top-0 z-10 -mx-6 mt-3 bg-surface px-6 py-2">
          <div
            className="-mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="Categorias"
          >
            {CATALOG.map((c) => {
              const active = c.id === category;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(c.id)}
                  className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-strong whitespace-nowrap transition-colors
                    ${active ? "bg-primary text-on-primary" : "border border-line bg-surface text-fg-2"}`}
                >
                  <ThemedIcon emoji={c.emoji} icon={c.icon} iconClassName="h-4 w-4" />
                  {t(c.name)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {items.map((item) => {
          const has = inList.has(item.key);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => add(item.name)}
              aria-label={has ? `${item.name} (já está na lista)` : `Adicionar ${item.name}`}
              className={`flex h-10 items-center gap-1.5 rounded-full pr-3.5 pl-2.5 text-sm font-meta transition-colors active:scale-95
                ${has ? "bg-accent-soft text-accent" : "border border-line bg-surface text-fg hover:bg-soft"}`}
            >
              {has ? <Check className="h-4 w-4" strokeWidth={2.6} /> : <Plus className="h-4 w-4 text-fg-3" />}
              {item.name}
            </button>
          );
        })}

        {query.trim() && items.length === 0 && (
          <div className="w-full py-4 text-center text-sm text-fg-2">
            <p>Não está no catálogo.</p>
            <button
              type="button"
              onClick={async () => {
                await add(query.trim());
                setQuery("");
              }}
              className="mt-2 font-strong text-link underline"
            >
              {`Adicionar '${query.trim()}' mesmo assim`}
            </button>
          </div>
        )}
      </div>

      <Button className="mt-5 w-full" size="lg" onClick={onClose}>
        {added > 0 ? `Concluído · ${added} ${added === 1 ? "item adicionado" : "itens adicionados"}` : "Concluído"}
      </Button>
    </BottomSheet>
  );
}

/** Nomes (normalizados) dos itens de uma lista, para marcar com ✓ no catálogo. */
export function namesInList(items = []) {
  return new Set(items.map((i) => normalizeName(i.name)));
}
