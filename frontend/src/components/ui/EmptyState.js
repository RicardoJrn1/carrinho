"use client";

import { motion } from "framer-motion";
import { Inbox } from "lucide-react";
import ThemedIcon from "./ThemedIcon";

/** Estado vazio: emoji (Cartoon) ou ícone (Moderno) + título + texto. */
export default function EmptyState({ emoji = "🧺", icon = Inbox, title, text, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col items-center px-6 py-12 text-center"
    >
      <span className="mb-4 flex items-center justify-center moderno:h-12 moderno:w-12 moderno:rounded-full moderno:border moderno:border-line moderno:bg-surface">
        <ThemedIcon emoji={emoji} icon={icon} emojiClassName="text-6xl" iconClassName="h-5 w-5 text-fg-2" />
      </span>
      <h3 className="heading text-xl moderno:text-lg">{title}</h3>
      {text && <p className="mt-1 max-w-xs text-fg-2 moderno:text-sm">{text}</p>}
      {children && <div className="mt-5">{children}</div>}
    </motion.div>
  );
}
