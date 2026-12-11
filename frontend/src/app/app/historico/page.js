"use client";

import { motion } from "framer-motion";
import { ChevronRight, Receipt } from "lucide-react";
import { useState } from "react";
import BudgetMeter from "@/components/history/BudgetMeter";
import BudgetSheet from "@/components/history/BudgetSheet";
import MonthlyChart from "@/components/history/MonthlyChart";
import StoreStatsCard from "@/components/history/StoreStatsCard";
import TripSheet from "@/components/history/TripSheet";
import PageHeader from "@/components/layout/PageHeader";
import StoreBadge from "@/components/stores/StoreBadge";
import EmptyState from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import { useGroups, useStats, useStores, useTrips } from "@/hooks/useApi";
import { formatEuro, formatShortDate, plural } from "@/lib/format";
import { t } from "@/lib/i18n";
import { findStore } from "@/lib/stores";

export default function HistoryPage() {
  const { data: stats } = useStats();
  const { data: trips } = useTrips();
  const { data: stores = [] } = useStores();
  const { data: groups = [] } = useGroups();
  // Com mais de um grupo, cada compra diz de que grupo foi (ex.: «Viagem»).
  const groupName = (id) => (groups.length > 1 ? groups.find((g) => g.id === id)?.name : null);
  const [openTrip, setOpenTrip] = useState(null);
  const [editingBudget, setEditingBudget] = useState(false);

  if (!stats || !trips) return <PageLoader />;

  const grandTotal = stats.stores.reduce((sum, s) => sum + Number(s.totalSpent), 0) || 1;
  const diff = Number(stats.spentThisMonth) - Number(stats.spentLastMonth);

  return (
    <>
      <PageHeader subtitle={t("Quanto gastaram")} title="Gastos" />

      {trips.length === 0 ? (
        <EmptyState
          emoji="🧾"
          icon={Receipt}
          title="Ainda sem compras"
          text={t("Quando finalizar uma compra numa lista, o total e os preços aparecem aqui para servir de base à próxima vez.")}
        >
          <div className="w-72 max-w-full rounded-card border border-line bg-surface p-4 text-left">
            <p className="text-sm font-strong text-fg-2">Orçamento mensal</p>
            <BudgetMeter spent={stats.spentThisMonth} budget={stats.monthlyBudget} onEdit={() => setEditingBudget(true)} />
          </div>
        </EmptyState>
      ) : (
        <>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 rounded-card bg-linear-to-br from-hero-from to-hero-to p-5 moderno:border moderno:border-line"
          >
            <p className="text-sm font-strong text-fg-2">Este mês</p>
            <p className="heading text-4xl">{formatEuro(stats.spentThisMonth)}</p>
            <p className="mt-1 text-sm font-meta text-fg-2">
              {stats.tripsThisMonth} {stats.tripsThisMonth === 1 ? "compra" : "compras"} ·{" "}
              {Number(stats.spentLastMonth) > 0 ? (
                <span className={diff > 0 ? "text-danger" : "text-accent"}>
                  {diff > 0 ? "▲" : "▼"} {formatEuro(Math.abs(diff))} vs. mês passado
                </span>
              ) : (
                "sem dados do mês passado"
              )}
            </p>
            <BudgetMeter spent={stats.spentThisMonth} budget={stats.monthlyBudget} onEdit={() => setEditingBudget(true)} />
          </motion.div>

          {stats.months?.length > 0 && (
            <div className="mb-8">
              <MonthlyChart months={stats.months} budget={stats.monthlyBudget} />
            </div>
          )}

          <h2 className="mb-3 heading text-xl">Por mercado</h2>
          <ul className="mb-8 space-y-3">
            {stats.stores.map((s, i) => (
              <StoreStatsCard
                key={s.storeId ?? "none"}
                store={findStore(stores, s.storeId)}
                stats={s}
                share={Number(s.totalSpent) / grandTotal}
                index={i}
              />
            ))}
          </ul>

          <h2 className="mb-3 heading text-xl">Últimas compras</h2>
          <ul className="space-y-2">
            {trips.map((trip, i) => {
              const store = findStore(stores, trip.storeId);
              const group = groupName(trip.groupId);
              return (
                <motion.li
                  key={trip.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(i, 10) * 0.04 }}
                >
                  <button
                    onClick={() => setOpenTrip(trip)}
                    className="flex w-full items-center gap-3 rounded-control bg-surface p-3 text-left shadow-soft ring-1 ring-line/60 transition-transform active:scale-[0.98]"
                  >
                    <StoreBadge store={store} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-strong">
                        {store.name}
                        {group && <span className="font-meta text-fg-3"> · {group}</span>}
                      </span>
                      <span className="block text-xs font-meta text-fg-3">
                        {formatShortDate(trip.purchasedAt)} · {plural(trip.itemCount, "item", "itens")}{trip.userName && ` · ${trip.userName}`}
                        {trip.donation != null && ` · doação ${formatEuro(trip.donation)}`}
                      </span>
                    </span>
                    <span className="heading text-lg tabular-nums">{formatEuro(trip.total)}</span>
                    <ChevronRight className="h-4 w-4 text-fg-3" />
                  </button>
                </motion.li>
              );
            })}
          </ul>
        </>
      )}

      <BudgetSheet open={editingBudget} onClose={() => setEditingBudget(false)} current={stats.monthlyBudget ?? null} />

      <TripSheet
        tripId={openTrip?.id}
        store={openTrip ? findStore(stores, openTrip.storeId) : null}
        onClose={() => setOpenTrip(null)}
      />
    </>
  );
}
