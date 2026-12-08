"use client";

import { motion } from "framer-motion";
import { ChevronRight, ShoppingCart } from "lucide-react";
import Link from "next/link";
import StoreBadge from "@/components/stores/StoreBadge";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { formatEuro } from "@/lib/format";

/**
 * store: mercado da lista (logótipo no ícone) ou null = "sem preferência" (🛒).
 * cartTotal: soma dos itens riscados com preço (o que já está no carrinho desta lista).
 */
export default function ListCard({ list, store, cartTotal, index = 0 }) {
  const progress = list.itemCount ? list.checkedCount / list.itemCount : 0;
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.05, type: "spring", stiffness: 300, damping: 28 }}
    >
      <Link
        href={`/app/lista/${list.id}`}
        className="flex items-center gap-4 rounded-card bg-surface p-4 shadow-soft ring-1 ring-line/60 transition-transform active:scale-[0.98]"
      >
        {store ? (
          <StoreBadge store={store} size={56} shape="square" />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-tile bg-tile text-3xl">
            <ThemedIcon emoji="🛒" icon={ShoppingCart} iconClassName="h-6 w-6 text-fg-2" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate heading text-lg">{list.name}</span>
          <span className="block text-sm font-meta text-fg-3">
            {list.itemCount === 0 ? "Vazia" : `${list.checkedCount} de ${list.itemCount} no carrinho`}
            {cartTotal > 0 && ` · ${formatEuro(cartTotal)}`}
          </span>
          <span className="mt-2 block h-2 overflow-hidden rounded-full bg-subtle">
            <motion.span
              className="block h-full rounded-full bg-accent"
              initial={{ width: 0 }}
              animate={{ width: `${progress * 100}%` }}
              transition={{ delay: 0.2 + index * 0.05, type: "spring", stiffness: 80, damping: 18 }}
            />
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-fg-3" />
      </Link>
    </motion.li>
  );
}
