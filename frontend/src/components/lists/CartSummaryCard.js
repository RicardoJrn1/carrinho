"use client";

import { motion } from "framer-motion";
import { ChevronRight, ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import StoreBadge from "@/components/stores/StoreBadge";
import BottomSheet from "@/components/ui/BottomSheet";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { formatEuro, formatQuantity, plural } from "@/lib/format";
import { findStore, storeKey } from "@/lib/stores";

/**
 * O que já está no carrinho (itens riscados) em todas as listas e mercados:
 * total, total de cada mercado e os itens. Itens riscados sem preço contam à parte.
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
    if (!byStore.has(key)) byStore.set(key, { store: findStore(stores, item.storeId), total: 0, count: 0, items: [] });
    const group = byStore.get(key);
    group.count++;
    group.items.push(item);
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

/** Cartão "No carrinho agora" da página inicial. Tocar abre a lista do que está na sacola. */
export default function CartSummaryCard({ summary }) {
  const [open, setOpen] = useState(false);
  if (!summary.count) return null;
  return (
    <>
      <motion.button
        type="button"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setOpen(true)}
        className="mb-6 block w-full rounded-card bg-surface p-4 text-left shadow-soft ring-1 ring-line/60 transition-colors hover:bg-soft"
        aria-label={`No carrinho agora: ${formatEuro(summary.total)}. Ver os itens`}
      >
        <span className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
            <ThemedIcon emoji="🛒" icon={ShoppingBag} emojiClassName="text-xl" iconClassName="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-strong tracking-wide text-fg-2 uppercase">No carrinho agora</span>
            <span className="block heading text-3xl tabular-nums">{formatEuro(summary.total)}</span>
            <span className="block text-xs font-meta text-fg-3">
              {plural(summary.count, "item riscado", "itens riscados")} em{" "}
              {plural(summary.groups.length, "mercado", "mercados")}
              {summary.missing > 0 && ` · ${summary.missing} sem preço`}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-0.5 self-center text-sm font-strong text-fg-2">
            Ver itens <ChevronRight className="h-4 w-4" />
          </span>
        </span>
        {summary.groups.length > 1 && (
          <span className="mt-3 flex flex-wrap gap-2">
            {summary.groups.map((g) => (
              <span key={g.store.id ?? "none"} className="flex items-center gap-1.5 rounded-full bg-soft py-1 pr-3 pl-1 text-sm">
                <StoreBadge store={g.store} size={22} />
                <span className="font-meta text-fg-2">{g.store.name}</span>
                <span className="font-strong tabular-nums">{formatEuro(g.total)}</span>
              </span>
            ))}
          </span>
        )}
      </motion.button>

      <CartSheet open={open} onClose={() => setOpen(false)} summary={summary} />
    </>
  );
}

/** Tudo o que está na sacola, por mercado, com o preço de cada item. Tocar num item abre a lista dele. */
function CartSheet({ open, onClose, summary }) {
  const router = useRouter();
  const go = (listId) => {
    onClose();
    router.push(`/app/lista/${listId}`);
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Na sacola">
      <p className="-mt-1 mb-4 text-sm text-fg-2">
        <strong className="font-strong text-fg">{formatEuro(summary.total)}</strong> ·{" "}
        {plural(summary.count, "item", "itens")}
        {summary.missing > 0 && ` · ${summary.missing} sem preço`}
      </p>
      <div className="space-y-5">
        {summary.groups.map((g) => (
          <section key={g.store.id ?? "none"}>
            <div className="mb-2 flex items-center gap-2.5">
              <StoreBadge store={g.store} size={30} />
              <div className="min-w-0 flex-1">
                <h3 className="truncate heading text-lg leading-tight">{g.store.name}</h3>
                <p className="text-xs font-meta text-fg-3">{plural(g.count, "item", "itens")}</p>
              </div>
              <span className="heading text-lg tabular-nums">{formatEuro(g.total)}</span>
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-control border border-line">
              {g.items.map((i) => {
                const qty = Number(i.quantity) || 1;
                return (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => go(i.listId)}
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-soft"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate font-strong">
                            {qty !== 1 || i.unit ? <span className="text-fg-3">{formatQuantity(qty)} {i.unit || "un"} · </span> : null}
                            {i.name}
                          </span>
                          {i.storeBrand && g.store.id != null && (
                            <span title={`Marca branca ${g.store.name}`} aria-label={`marca branca ${g.store.name}`} className="inline-flex shrink-0">
                              <StoreBadge store={g.store} size={16} />
                            </span>
                          )}
                        </span>
                        <span className="block truncate text-xs text-fg-3">lista «{i.listName}»</span>
                      </span>
                      <span className={`shrink-0 tabular-nums ${i.lineTotal != null ? "font-strong" : "text-sm text-fg-3"}`}>
                        {i.lineTotal != null ? formatEuro(i.lineTotal) : "sem preço"}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-fg-3" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </BottomSheet>
  );
}
