"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, CircleAlert, ListPlus, Plus, TriangleAlert, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import CartSummaryCard, { cartSummary } from "@/components/lists/CartSummaryCard";
import ItemSearch from "@/components/lists/ItemSearch";
import ListCard from "@/components/lists/ListCard";
import ListFormSheet from "@/components/lists/ListFormSheet";
import QuickAddSheet from "@/components/lists/QuickAddSheet";
import Avatar from "@/components/ui/Avatar";
import ThemedIcon from "@/components/ui/ThemedIcon";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import { useFamily, useLists, useOpenItems, useStats, useStores } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { budgetStatus, monthName } from "@/lib/budget";
import { precachePages } from "@/lib/pwa";
import { capitalize, formatEuro, greeting } from "@/lib/format";

export default function ListsPage() {
  const { user } = useAuth();
  const { data: lists, isLoading, mutate } = useLists();
  const { data: stats } = useStats();
  const { data: stores = [] } = useStores();
  const { data: family } = useFamily();
  const pendingRequests =
    family && family.ownerId === user?.id ? family.members.filter((m) => m.pending).length : 0;
  const [creating, setCreating] = useState(false);
  const { data: openItems = [] } = useOpenItems();
  // Adicionar um item diretamente a um mercado (sem abrir a lista): null = fechado.
  const [quickAdd, setQuickAdd] = useState(null);
  const cart = useMemo(() => cartSummary(openItems, stores), [openItems, stores]);
  // Total do carrinho de cada lista (para o cartão da lista).
  const cartByList = useMemo(() => {
    const totals = new Map();
    for (const i of openItems) {
      if (i.checked && i.lineTotal != null) totals.set(i.listId, (totals.get(i.listId) || 0) + Number(i.lineTotal));
    }
    return totals;
  }, [openItems]);
  const router = useRouter();
  const toast = useToast();

  const createList = async ({ name, storeId, savedListId, priceMode }) => {
    try {
      const list = await api("/api/lists", { method: "POST", body: { name, storeId, savedListId, priceMode, emoji: "🛒" } });
      mutate();
      router.push(`/app/lista/${list.id}`);
      return true;
    } catch (e) {
      toast(e.message, "error");
      return false;
    }
  };

  // Guarda já as páginas das listas (e do resto da app) para abrirem sem rede.
  const listIds = lists?.map((l) => l.id).join(",");
  useEffect(() => {
    if (listIds === undefined) return;
    const listPages = listIds ? listIds.split(",").map((id) => `/app/lista/${id}`) : [];
    precachePages(["/app", "/app/historico", "/app/precos", "/app/familia", ...listPages]);
  }, [listIds]);

  const firstName = capitalize(user?.name);
  const budget = stats ? budgetStatus(stats.spentThisMonth, stats.monthlyBudget) : null;

  return (
    <>
      <PageHeader
        subtitle={
          <>
            {greeting()}, {firstName}
            <span className="moderno:hidden"> 👋</span>
          </>
        }
        title="As vossas listas"
        action={<Avatar name={user?.name} color={user?.avatarColor} size={44} />}
      />

      {stats && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-6 grid grid-cols-2 gap-3"
        >
          <div className="rounded-card bg-tint-1 p-4 moderno:border moderno:border-line">
            <p className="text-xs font-strong text-fg-2 uppercase tracking-wide">Este mês</p>
            <p className="heading text-2xl">{formatEuro(stats.spentThisMonth)}</p>
            <p className="text-xs font-meta text-fg-3">
              {stats.tripsThisMonth} {stats.tripsThisMonth === 1 ? "compra" : "compras"}
              {budget && ` · de ${formatEuro(budget.budget)}`}
            </p>
          </div>
          <div className="rounded-card bg-tint-2 p-4 moderno:border moderno:border-line">
            <p className="text-xs font-strong text-fg-2 uppercase tracking-wide">Mês passado</p>
            <p className="heading text-2xl">{formatEuro(stats.spentLastMonth)}</p>
            <p className="text-xs font-meta text-fg-3">{user?.familyName}</p>
          </div>
        </motion.div>
      )}

      <ItemSearch openItems={openItems} stores={stores} onAdd={(name) => setQuickAdd({ name })} />

      <CartSummaryCard summary={cart} />

      {budget && budget.level !== "ok" && (
        <Link
          href="/app/historico"
          className={`mb-4 flex items-center gap-3 rounded-card border p-3.5 transition-colors
            ${budget.level === "over" ? "border-danger/30 bg-danger-soft" : "border-warning/30 bg-warning-soft"}`}
        >
          <ThemedIcon
            emoji={budget.level === "over" ? "🚨" : "⚠️"}
            icon={budget.level === "over" ? CircleAlert : TriangleAlert}
            iconClassName={`h-5 w-5 shrink-0 ${budget.level === "over" ? "text-danger" : "text-warning"}`}
          />
          <span className="flex-1 text-sm text-fg">
            <strong className="font-strong">
              {budget.level === "over"
                ? `Passou o orçamento de ${monthName(currentMonth())}`
                : `Já gastou ${budget.pct}% do orçamento de ${monthName(currentMonth())}`}
            </strong>
            <span className="block text-fg-2">
              {formatEuro(budget.spent)} de {formatEuro(budget.budget)}
              {budget.remaining >= 0 ? ` · faltam ${formatEuro(budget.remaining)}` : ` · ${formatEuro(-budget.remaining)} acima`}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 text-fg-3" />
        </Link>
      )}

      {pendingRequests > 0 && (
        <Link
          href="/app/familia"
          className="mb-4 flex items-center gap-3 rounded-card border border-line bg-surface p-3.5 shadow-soft transition-colors hover:bg-soft"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
            <UserPlus className="h-4 w-4" />
          </span>
          <span className="flex-1 text-sm">
            <strong className="font-strong">
              {pendingRequests === 1 ? "1 pedido" : `${pendingRequests} pedidos`} para entrar na família
            </strong>
            <span className="block text-fg-3">Toque para aprovar ou recusar</span>
          </span>
          <ChevronRight className="h-4 w-4 text-fg-3" />
        </Link>
      )}

      {isLoading && !lists ? (
        <PageLoader />
      ) : lists?.length === 0 ? (
        <EmptyState emoji="📝" icon={ListPlus} title="Ainda não há listas" text="Crie a primeira lista e comece a separar as compras por mercado.">
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-5 w-5" /> Criar lista
          </Button>
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence>
            {lists?.map((list, i) => (
              <ListCard
                key={list.id}
                list={list}
                store={stores.find((s) => s.id === list.storeId) ?? null}
                cartTotal={cartByList.get(list.id)}
                index={i}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {lists?.length > 0 && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setCreating(true)}
          className="fixed right-5 bottom-28 z-30 flex h-16 w-16 items-center justify-center rounded-card bg-primary text-on-primary shadow-lift"
          aria-label="Nova lista"
        >
          <Plus className="h-8 w-8" strokeWidth={2.6} />
        </motion.button>
      )}

      <ListFormSheet open={creating} onClose={() => setCreating(false)} onSubmit={createList} />

      <QuickAddSheet
        open={Boolean(quickAdd)}
        onClose={() => setQuickAdd(null)}
        initialName={quickAdd?.name ?? ""}
        lists={lists ?? []}
        stores={stores}
        openItems={openItems}
      />
    </>
  );
}

/** "2026-12" (mês atual, para o nome do mês no aviso de orçamento). */
function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
