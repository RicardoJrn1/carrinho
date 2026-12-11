"use client";

import { motion } from "framer-motion";
import { ChevronRight, ReceiptText, ShieldCheck } from "lucide-react";
import Link from "next/link";
import PageHeader from "@/components/layout/PageHeader";
import EmptyState from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import { useAdminStats, usePriceSettings } from "@/hooks/useApi";
import { t } from "@/lib/i18n";

/**
 * Administração: quantos utilizadores, famílias, listas e compras há na app.
 * Só para os administradores (PRICE_ADMINS no backend); só contagens, sem nomes nem dados das famílias.
 */
export default function AdminPage() {
  const { data: settings } = usePriceSettings();
  const isAdmin = settings?.manager === true;
  const { data: stats, error } = useAdminStats(isAdmin);

  const header = <PageHeader backHref="/app/familia" subtitle={t("Números da app")} title="Administração" />;

  if (!settings || (isAdmin && !stats && !error)) {
    return (
      <>
        {header}
        <PageLoader />
      </>
    );
  }
  if (!isAdmin || error) {
    return (
      <>
        {header}
        <EmptyState
          emoji="🔒"
          icon={ShieldCheck}
          title="Só para administradores"
          text={error && isAdmin ? error.message : t("Esta página é só para os administradores da app.")}
        />
      </>
    );
  }

  const updatedAt = new Date(stats.generatedAt).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });

  return (
    <>
      {header}

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4 rounded-card bg-linear-to-br from-hero-from to-hero-to p-5 moderno:border moderno:border-line"
      >
        <p className="text-sm font-strong text-fg-2">{t("Utilizadores")}</p>
        <p className="heading text-5xl tabular-nums">{stats.users}</p>
        <p className="mt-1 text-sm font-meta text-fg-2">
          {stats.newUsers7d} {stats.newUsers7d === 1 ? "novo" : "novos"} nos últimos 7 dias · {stats.newUsers30d} em 30 dias
        </p>
      </motion.div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <Tile label={t("Com utilizador e senha")} value={stats.accountUsers} />
        <Tile label="Só com o código da família" value={stats.codeUsers} />
        <Tile label={t("À espera de aprovação")} value={stats.pendingUsers} />
        <Tile label="Sem família" value={stats.usersWithoutFamily} />
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <Tile label="Famílias" value={stats.families} note={`${stats.activeFamilies30d} com compras em 30 dias`} />
        <Tile label="Listas" value={stats.lists} />
        <Tile label="Compras" value={stats.trips} note={`${stats.trips30d} nos últimos 30 dias`} wide />
      </div>

      <Link
        href="/app/admin/importar"
        className="mb-4 flex items-center gap-3 rounded-card bg-surface p-4 shadow-soft ring-1 ring-line/60 transition-colors hover:bg-soft"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-tile bg-subtle text-fg-2">
          <ReceiptText className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block heading text-base">Importar preços</span>
          <span className="block text-sm font-meta text-fg-2">
            {t("Cole uma nota de compras e grave os preços como estimados de um mercado")}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-fg-3" />
      </Link>

      <p className="px-1 text-xs text-fg-3">
        Atualizado às {updatedAt}. Só contagens: esta página não mostra nomes nem dados das famílias.
      </p>
    </>
  );
}

function Tile({ label, value, note, wide = false }) {
  return (
    <div className={`rounded-card bg-surface p-4 shadow-soft ring-1 ring-line/60 ${wide ? "col-span-2" : ""}`}>
      <p className="text-xs font-strong tracking-wide text-fg-3 uppercase">{label}</p>
      <p className="heading text-3xl tabular-nums">{value}</p>
      {note && <p className="text-xs font-meta text-fg-3">{note}</p>}
    </div>
  );
}
