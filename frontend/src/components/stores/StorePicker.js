"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { NO_STORE } from "@/lib/stores";
import StoreBadge from "./StoreBadge";

/** Grelha para escolher um mercado (inclui "Sem preferência"). */
export default function StorePicker({ stores = [], value, onChange, includeNone = true }) {
  const options = includeNone ? [...stores, NO_STORE] : stores;
  return (
    <div className="grid grid-cols-2 gap-2">
      {options.map((store) => {
        const selected = (value ?? null) === store.id;
        return (
          <motion.button
            key={store.id ?? "none"}
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => onChange(store.id)}
            className={`relative flex items-center gap-2.5 rounded-control border cartoon:border-2 p-2.5 text-left text-sm font-strong transition-colors
              ${selected ? "border-focus bg-soft" : "border-line bg-surface hover:bg-soft"}`}
            aria-pressed={selected}
          >
            <StoreBadge store={store} size={32} />
            <span className="min-w-0 flex-1 truncate">{store.name}</span>
            {selected && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-fg">
                <Check className="h-4 w-4" strokeWidth={3} />
              </motion.span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
