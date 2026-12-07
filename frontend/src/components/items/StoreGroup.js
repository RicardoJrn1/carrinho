"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ShoppingBag } from "lucide-react";
import { formatEuro } from "@/lib/format";
import { computeTotals } from "@/lib/totals";
import StoreBadge from "@/components/stores/StoreBadge";
import ItemRow from "./ItemRow";

/** Bloco de itens de um mercado: cabeçalho com subtotal + itens (riscados vão para o fim). */
export default function StoreGroup({ store, items, showHeader = true, showStoreOnItems = false, storesById, onToggle, onOpen, onDelete, onCheckout }) {
  const totals = computeTotals(items);
  const sorted = [...items].sort((a, b) => Number(a.checked) - Number(b.checked));

  return (
    <motion.section layout className="space-y-2">
      {showHeader && (
        <div className="flex items-center gap-2.5 px-1 pt-2">
          <StoreBadge store={store} size={30} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate heading text-lg leading-tight">{store.name}</h2>
            <p className="text-xs font-meta text-fg-3">
              {totals.checked} de {totals.count} no carrinho
              {totals.estimate > 0 && <> · ~{formatEuro(totals.estimate)}</>}
            </p>
          </div>
          <AnimatePresence>
            {totals.checked > 0 && onCheckout && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={() => onCheckout(store.id)}
                className="flex items-center gap-1.5 rounded-full bg-accent-fill px-3 py-1.5 text-xs font-strong text-on-accent shadow-soft"
              >
                <ShoppingBag className="h-3.5 w-3.5" strokeWidth={2.6} />
                Finalizar
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}
      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {sorted.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              store={storesById?.(item.storeId)}
              showStore={showStoreOnItems}
              onToggle={onToggle}
              onOpen={onOpen}
              onDelete={onDelete}
            />
          ))}
        </AnimatePresence>
      </ul>
    </motion.section>
  );
}
