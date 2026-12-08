"use client";

import { motion } from "framer-motion";
import { ShoppingBag } from "lucide-react";
import StoreBadge from "@/components/stores/StoreBadge";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { formatEuro, plural } from "@/lib/format";
import { findStore, storeKey } from "@/lib/stores";

/**
 * Total do que já está no carrinho (itens riscados) em todas as listas e mercados,
 * com o valor de cada mercado. Itens riscados sem preço contam à parte.
 */
export function cartSummary(openItems = [], stores = []) {
  const byStore = new Map();
  let total = 0;
  let missing = 0;
  let count = 0;
  for (const item of openItems) {
    if (!item.checked) continue;
    count++;
    const key = storeKey(item.storeId);
    if (!byStore.has(key)) byStore.set(key, { store: findStore(stores, item.storeId), total: 0, count: 0 });
    const group = byStore.get(key);
    group.count++;
    if (item.lineTotal != null) {
      total += Number(item.lineTotal);
      group.total += Number(item.lineTotal);
    } else {
      missing++;
    }
  }
  const order = [...stores.map((s) => storeKey(s.id)), "none"];
  const groups = [...byStore.entries()].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b)).map(([, g]) => g);
  return { total, missing, count, groups };
}

export default function CartSummaryCard({ summary }) {
  if (!summary.count) return null;
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6 rounded-card bg-surface p-4 shadow-soft ring-1 ring-line/60"
      aria-label="No carrinho agora"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          <ThemedIcon emoji="🛒" icon={ShoppingBag} emojiClassName="text-xl" iconClassName="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-strong tracking-wide text-fg-2 uppercase">No carrinho agora</p>
          <p className="heading text-3xl tabular-nums">{formatEuro(summary.total)}</p>
          <p className="text-xs font-meta text-fg-3">
            {plural(summary.count, "item riscado", "itens riscados")} em{" "}
            {plural(summary.groups.length, "mercado", "mercados")}
            {summary.missing > 0 && ` · ${summary.missing} sem preço`}
          </p>
        </div>
      </div>
      {summary.groups.length > 1 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {summary.groups.map((g) => (
            <li key={g.store.id ?? "none"} className="flex items-center gap-1.5 rounded-full bg-soft py-1 pr-3 pl-1 text-sm">
              <StoreBadge store={g.store} size={22} />
              <span className="font-meta text-fg-2">{g.store.name}</span>
              <span className="font-strong tabular-nums">{formatEuro(g.total)}</span>
            </li>
          ))}
        </ul>
      )}
    </motion.section>
  );
}
