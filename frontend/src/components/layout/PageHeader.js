"use client";

import { motion } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";

export default function PageHeader({ title, subtitle, backHref, action }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 pt-6 pb-4"
    >
      {backHref && (
        <Link
          href={backHref}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-surface shadow-soft ring-1 ring-line transition-transform active:scale-90"
          aria-label="Voltar"
        >
          <ChevronLeft className="h-6 w-6" />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        {subtitle && <p className="text-sm font-meta text-fg-2">{subtitle}</p>}
        <h1 className="truncate heading text-[1.75rem] leading-tight">{title}</h1>
      </div>
      {action}
    </motion.header>
  );
}
