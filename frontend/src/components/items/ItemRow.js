"use client";

import { motion } from "framer-motion";
import { Check, Plus } from "lucide-react";
import { formatEuro, formatQuantity } from "@/lib/format";
import StoreBadge from "@/components/stores/StoreBadge";

/**
 * Linha de um item da lista.
 * Tocar no círculo risca/desrisca; tocar no resto abre os detalhes (preço, mercado, quantidade).
 */
export default function ItemRow({ item, store, showStore, onToggle, onOpen }) {
  const qty = Number(item.quantity) || 1;
  const showQty = qty !== 1 || item.unit;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: item.pending ? 0.6 : 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      className={`flex items-center gap-3 rounded-control px-3 py-2.5 transition-colors
        ${item.checked ? "bg-subtle/60" : "bg-surface shadow-soft ring-1 ring-line/70"}`}
    >
      <motion.button
        type="button"
        whileTap={{ scale: 0.8 }}
        onClick={() => onToggle(item)}
        disabled={item.pending}
        className={`flex h-7 w-7 cartoon:h-8 cartoon:w-8 shrink-0 items-center justify-center rounded-full border-2 cartoon:border-[2.5px] transition-colors
          ${item.checked ? "border-accent bg-accent-fill" : "border-line bg-surface hover:border-accent"}`}
        aria-label={item.checked ? `Desmarcar ${item.name}` : `Marcar ${item.name} como comprado`}
        aria-pressed={item.checked}
      >
        {item.checked && (
          <motion.span initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }}>
            <Check className="h-4 w-4 text-on-accent" strokeWidth={3} />
          </motion.span>
        )}
      </motion.button>

      <button
        type="button"
        onClick={() => onOpen(item)}
        disabled={item.pending}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="relative inline-block max-w-full">
            <span className={`block truncate font-strong transition-colors ${item.checked ? "text-fg-3" : "text-fg"}`}>
              {item.name}
            </span>
            <motion.span
              className="absolute top-1/2 left-0 h-[2px] rounded-full bg-fg-3"
              initial={false}
              animate={{ width: item.checked ? "100%" : "0%" }}
              transition={{ duration: 0.28, ease: "easeOut" }}
            />
          </span>
          <span className="flex items-center gap-1.5 text-xs font-meta text-fg-3">
            {showStore && store && (
              <>
                <StoreBadge store={store} size={14} />
                <span className="truncate">{store.name}</span>
              </>
            )}
            {showStore && store && showQty && <span>·</span>}
            {showQty && (
              <span>
                {formatQuantity(qty)} {item.unit || "un"}
              </span>
            )}
            {item.addedByName && !showStore && !showQty && <span>por {item.addedByName}</span>}
          </span>
        </span>

        <PriceTag item={item} qty={qty} />
      </button>
    </motion.li>
  );
}

function PriceTag({ item, qty }) {
  if (item.unitPrice != null) {
    return (
      <span className="shrink-0 text-right">
        <span className={`block heading tabular-nums ${item.checked ? "text-fg-2" : ""}`}>
          {formatEuro(item.lineTotal ?? qty * item.unitPrice)}
        </span>
        {qty !== 1 && <span className="block text-[11px] text-fg-3 tabular-nums">{formatEuro(item.unitPrice)}/{item.unit || "un"}</span>}
      </span>
    );
  }
  if (item.estimatedUnitPrice != null) {
    return (
      <span className="shrink-0 text-right" title="Estimativa com base no último preço pago">
        <span className="block font-meta text-fg-2 tabular-nums">~{formatEuro(qty * item.estimatedUnitPrice)}</span>
        <span className="block text-[11px] text-fg-3">{item.estimateFromOtherStore ? "outro mercado" : "última vez"}</span>
      </span>
    );
  }
  return (
    <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-highlight px-2.5 py-1 text-xs font-strong text-fg-2">
      <Plus className="h-3 w-3" strokeWidth={3} /> preço
    </span>
  );
}
