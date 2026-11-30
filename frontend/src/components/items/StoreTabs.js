"use client";

import { motion } from "framer-motion";
import StoreBadge from "@/components/stores/StoreBadge";

export const ALL_TAB = "all";

/**
 * Separadores no topo da lista: "Todos" + um por mercado com itens.
 * tabs: [{ key, store, total, checked }]
 * O separador ativo fica na cor do mercado (Cartoon) ou escuro/claro invertido (Moderno).
 */
export default function StoreTabs({ tabs, active, onChange, totalCount }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max gap-2" role="tablist" aria-label="Mercados">
        <Tab active={active === ALL_TAB} onClick={() => onChange(ALL_TAB)} label="Todos" count={totalCount} color="#fde4e0" />
        {tabs.map((t) => (
          <Tab
            key={t.key}
            active={active === t.key}
            onClick={() => onChange(t.key)}
            label={t.store.name}
            count={`${t.checked}/${t.total}`}
            color={t.store.color}
            store={t.store}
          />
        ))}
      </div>
    </div>
  );
}

function Tab({ active, onClick, label, count, color, store }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`relative flex h-11 moderno:h-10 items-center gap-2 rounded-full pr-4 text-sm font-strong whitespace-nowrap transition-colors
        ${store ? "pl-1.5" : "pl-4"} ${active ? "text-fg moderno:text-on-primary" : "text-fg-2"}`}
      style={{ "--tab": color }}
    >
      {active ? (
        <motion.span
          layoutId="store-tab"
          className="absolute inset-0 rounded-full shadow-soft cartoon:bg-[var(--tab)] moderno:bg-primary"
          transition={{ type: "spring", stiffness: 500, damping: 40 }}
        />
      ) : (
        <span className="absolute inset-0 rounded-full border border-line bg-surface" />
      )}
      {store && <StoreBadge store={store} size={28} className="relative" />}
      <span className="relative">{label}</span>
      <span
        className={`relative rounded-full px-1.5 text-xs tabular-nums
          ${active ? "bg-surface/70 moderno:bg-white/15" : "bg-soft"}`}
      >
        {count}
      </span>
    </button>
  );
}
