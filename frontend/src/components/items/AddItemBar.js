"use client";

import { AnimatePresence, motion } from "framer-motion";
import { LayoutGrid, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePrices } from "@/hooks/useApi";
import { searchCatalog } from "@/lib/catalog";
import { formatEuro } from "@/lib/format";
import { findStore } from "@/lib/stores";
import { normalizeName } from "@/lib/text";
import StoreBadge from "@/components/stores/StoreBadge";

const MAX_SUGGESTIONS = 6;

/**
 * Campo para adicionar itens rapidamente.
 *  - "2 leite" adiciona 2 unidades de leite
 *  - sugere produtos já comprados antes (com o último preço) e itens do catálogo de essenciais
 *  - onPickStore: se existir, o logótipo é um botão para escolher o mercado; senão é fixo
 *  - onOpenCatalog: botão que abre o catálogo de essenciais
 *  - priceSource: de onde vêm os preços das sugestões ("estimated" ou "mixed", conforme a lista)
 */
export default function AddItemBar({ storeId, stores, onAdd, onPickStore, onOpenCatalog, priceSource = "mixed" }) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);
  const store = findStore(stores, storeId);

  // Espera o utilizador parar de escrever antes de pedir sugestões.
  useEffect(() => {
    const t = setTimeout(() => setQuery(parse(text).name), 220);
    return () => clearTimeout(t);
  }, [text]);

  const { data: matches } = usePrices(query.length >= 2 ? query : null, priceSource);
  const suggestions = [];
  if (focused && query.length >= 2) {
    const typed = normalizeName(query);
    // 1.º o que a família já comprou (tem preço); depois completa com o catálogo.
    const bought = (matches || []).filter((p) => normalizeName(p.name) !== typed).slice(0, 4);
    const seen = new Set([typed, ...bought.map((p) => normalizeName(p.name))]);
    const fromCatalog = searchCatalog(query)
      .filter((c) => !seen.has(c.key))
      .slice(0, MAX_SUGGESTIONS - bought.length)
      .map((c) => ({ key: `catalogo-${c.key}`, name: c.name, prices: [] }));
    suggestions.push(...bought, ...fromCatalog);
  }

  // onAdd pode devolver false (ex.: cancelou o aviso de item repetido): aí o texto fica no campo.
  const submit = async (name) => {
    const parsed = parse(name ?? text);
    if (!parsed.name) return;
    const added = await onAdd({ name: parsed.name, quantity: parsed.quantity, storeId });
    if (added === false) return;
    setText("");
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div className="relative">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-center gap-2 rounded-card bg-surface p-1.5 pl-2 shadow-soft ring-1 cartoon:ring-2 ring-line focus-within:ring-focus"
      >
        {onPickStore ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={onPickStore}
            className="relative shrink-0 rounded-full"
            aria-label={`Mercado: ${store.name}. Toque para mudar`}
            title="Escolher mercado"
          >
            <StoreBadge store={store} size={38} />
            <span className="absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full bg-surface text-[9px] leading-[14px] font-strong text-fg-2 shadow-soft">
              ▾
            </span>
          </motion.button>
        ) : (
          <StoreBadge store={store} size={38} />
        )}
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder={storeId != null ? `Adicionar no ${store.name}…` : "Adicionar item…"}
          className="h-11 min-w-0 flex-1 bg-transparent text-base font-meta outline-none placeholder:font-normal placeholder:text-fg-3"
          maxLength={120}
          enterKeyHint="done"
          aria-label="Novo item"
        />
        {onOpenCatalog && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={onOpenCatalog}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-soft text-fg-2 transition-colors hover:text-fg"
            aria-label="Escolher dos essenciais"
            title="Escolher dos essenciais"
          >
            <LayoutGrid className="h-5 w-5" />
          </motion.button>
        )}
        <motion.button
          type="submit"
          whileTap={{ scale: 0.85, rotate: 90 }}
          disabled={!text.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-primary text-on-primary transition-opacity disabled:opacity-40"
          aria-label="Adicionar"
        >
          <Plus className="h-6 w-6" strokeWidth={2.8} />
        </motion.button>
      </form>

      <AnimatePresence>
        {suggestions.length > 0 && (
          <motion.ul
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-control bg-surface shadow-lift ring-1 ring-line"
          >
            {suggestions.map((p) => {
              const here = p.prices.find((x) => x.storeId === storeId) || p.prices[0];
              return (
                <li key={p.key}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => submit(withQuantity(text, p.name))}
                    className="flex w-full items-center justify-between px-4 py-3 text-left font-meta hover:bg-soft"
                  >
                    <span className="truncate">{p.name}</span>
                    {here && <span className="text-sm text-fg-3 tabular-nums">{formatEuro(here.unitPrice)}</span>}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/** "3 bananas" → { quantity: 3, name: "bananas" } */
function parse(raw) {
  const value = raw.trim();
  const match = value.match(/^(\d+(?:[.,]\d+)?)\s*x?\s+(.+)$/i);
  if (match) return { quantity: Number(match[1].replace(",", ".")), name: match[2].trim() };
  return { quantity: 1, name: value };
}

function withQuantity(raw, name) {
  const { quantity } = parse(raw);
  return quantity !== 1 ? `${quantity} ${name}` : name;
}
