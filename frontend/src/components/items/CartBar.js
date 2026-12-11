"use client";

import { motion } from "framer-motion";
import { ShoppingBag } from "lucide-react";
import AnimatedEuro from "@/components/ui/AnimatedNumber";
import { formatEuro } from "@/lib/format";

/**
 * Barra fixa no fundo do ecrã com a calculadora do carrinho:
 * total já no carrinho, previsão da lista e a média habitual no mercado.
 */
export default function CartBar({ totals, usualSpend, onCheckout }) {
  const progress = totals.count ? totals.checked / totals.count : 0;

  return (
    <motion.div
      initial={{ y: 120 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30, delay: 0.1 }}
      className="fixed inset-x-0 bottom-0 z-40 pb-safe"
    >
      <div className="mx-auto max-w-lg px-4">
        <div className="overflow-hidden rounded-card bg-surface shadow-lift ring-1 ring-line">
          <div className="h-1.5 bg-subtle">
            <motion.div
              className="h-full rounded-r-full bg-accent"
              animate={{ width: `${progress * 100}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            />
          </div>
          <div className="flex items-center gap-3 p-3 pl-5">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-strong text-fg-3 uppercase tracking-wide">No carrinho</p>
              {/* Com a estimativa dos itens sem preço ("~" se houver) — o valor ao finalizar é o dos preços anotados. */}
              <span className="flex items-baseline gap-0.5">
                {totals.cartEstimated > 0 && <span className="heading text-xl text-fg-2">~</span>}
                <AnimatedEuro value={totals.cartEstimate} className="heading text-2xl" />
              </span>
              <p className="truncate text-xs font-meta text-fg-2">
                {/* "~" só quando há preços estimados (último preço conhecido, ainda não confirmado) */}
                Previsto {totals.estimated > 0 && "~"}
                {formatEuro(totals.estimate)}
                {totals.missing > 0 && ` · ${totals.missing} sem preço`}
                {usualSpend != null && ` · costuma gastar ${formatEuro(usualSpend)}`}
              </p>
            </div>
            {onCheckout && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                disabled={totals.checked === 0}
                onClick={onCheckout}
                className="flex h-14 shrink-0 flex-col items-center justify-center rounded-control bg-accent-fill px-4 text-on-accent shadow-soft transition-opacity disabled:opacity-40"
              >
                <ShoppingBag className="h-5 w-5" strokeWidth={2.4} />
                <span className="text-xs font-strong">Finalizar</span>
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
