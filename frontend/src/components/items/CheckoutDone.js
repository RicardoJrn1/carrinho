"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect } from "react";
import { formatEuro } from "@/lib/format";
import { t } from "@/lib/i18n";

const SHOW_MS = 1700;

/**
 * Pequena animação ao finalizar uma compra: um visto que se desenha, "Compra guardada" e o total.
 * Dura menos de 2 segundos, não bloqueia o ecrã (toques passam) e respeita "reduzir movimento".
 * done: { store, total } enquanto aparece; onDone: chamado ao desaparecer.
 */
export default function CheckoutDone({ done, onDone }) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(onDone, SHOW_MS);
    return () => clearTimeout(timer);
  }, [done, onDone]);

  return (
    <AnimatePresence>
      {done && (
        <motion.div
          key="compra-guardada"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-canvas/40 px-6"
        >
          <motion.div
            initial={reduce ? false : { scale: 0.85, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={reduce ? undefined : { scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            className="flex min-w-56 flex-col items-center rounded-card bg-surface px-8 py-6 text-center shadow-lift ring-1 ring-line"
          >
            <svg viewBox="0 0 52 52" className="h-16 w-16 text-accent" aria-hidden>
              <motion.circle
                cx="26"
                cy="26"
                r="23"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                className="opacity-25"
                initial={reduce ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
              />
              <motion.path
                d="M15 27 l7.5 7.5 L37 19"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reduce ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.35, delay: 0.3, ease: "easeOut" }}
              />
            </svg>
            <p className="mt-3 heading text-xl">{t("Compra guardada")}</p>
            <p className="text-sm font-meta text-fg-2">
              {done.store?.name} · <span className="tabular-nums">{formatEuro(done.total)}</span>
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
