"use client";

import { motion } from "framer-motion";
import StoreBadge from "@/components/stores/StoreBadge";
import { formatEuro, formatShortDate } from "@/lib/format";
import { t } from "@/lib/i18n";

/** Resumo de gastos num mercado + previsão para a próxima ida. */
export default function StoreStatsCard({ store, stats, share, index }) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="rounded-card bg-surface p-4 shadow-soft ring-1 ring-line/60"
    >
      <div className="flex items-center gap-3">
        <StoreBadge store={store} size={42} />
        <div className="min-w-0 flex-1">
          <p className="truncate heading text-lg">{store.name}</p>
          <p className="text-xs font-meta text-fg-3">
            {stats.tripCount} {stats.tripCount === 1 ? "compra" : "compras"} · {t("última a {date}", { date: formatShortDate(stats.lastTripAt) })}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-strong text-fg-3 uppercase">Próxima ida</p>
          <p className="heading text-xl">~{formatEuro(stats.nextTripEstimate)}</p>
        </div>
      </div>

      <div className="mt-3 h-1.5 cartoon:h-2.5 overflow-hidden rounded-full bg-subtle">
        <motion.div
          className="h-full rounded-full cartoon:bg-[var(--bar)] moderno:bg-fg"
          style={{ "--bar": store.color }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(4, share * 100)}%` }}
          transition={{ delay: 0.2 + index * 0.06, type: "spring", stiffness: 70, damping: 16 }}
        />
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Stat label="Média" value={formatEuro(stats.averagePerTrip)} />
        <Stat label="Última" value={formatEuro(stats.lastTripTotal)} />
        <Stat label="Total" value={formatEuro(stats.totalSpent)} />
      </dl>
    </motion.li>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-control bg-soft px-2 py-2">
      <dt className="text-[11px] font-strong text-fg-3 uppercase">{label}</dt>
      <dd className="font-strong tabular-nums">{value}</dd>
    </div>
  );
}
