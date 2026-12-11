"use client";

import { motion } from "framer-motion";
import { CircleAlert, TriangleAlert } from "lucide-react";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { budgetStatus } from "@/lib/budget";
import { formatEuro } from "@/lib/format";
import { t } from "@/lib/i18n";

// Cor do preenchimento pela gravidade; a calha é um tom claro da mesma cor.
const LEVEL = {
  ok: { fill: "bg-chart", track: "bg-accent-soft" },
  warning: { fill: "bg-warning", track: "bg-warning-soft" },
  over: { fill: "bg-danger", track: "bg-danger-soft" },
};

/**
 * Medidor do orçamento do mês: barra (verde → atenção → passou) + texto.
 * O estado nunca é só cor: vai sempre com ícone e frase.
 */
export default function BudgetMeter({ spent, budget, onEdit }) {
  const status = budgetStatus(spent, budget);
  if (!status) {
    return (
      <button type="button" onClick={onEdit} className="mt-3 text-sm font-strong text-link underline underline-offset-2">
        Definir orçamento mensal
      </button>
    );
  }
  const style = LEVEL[status.level];

  return (
    <div className="mt-4">
      <div
        className={`h-2.5 overflow-hidden rounded-full ${style.track}`}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={status.budget}
        aria-valuenow={status.spent}
        aria-label="Orçamento do mês"
      >
        <motion.div
          className={`h-full rounded-full ${style.fill}`}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(status.ratio, 1) * 100}%` }}
          transition={{ type: "spring", stiffness: 90, damping: 20 }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-sm">
        <p className="font-meta text-fg-2">
          {status.pct}% de {formatEuro(status.budget)} ·{" "}
          {status.remaining >= 0 ? `faltam ${formatEuro(status.remaining)}` : `passou ${formatEuro(-status.remaining)}`}
        </p>
        {onEdit && (
          <button type="button" onClick={onEdit} className="shrink-0 font-strong text-link underline underline-offset-2">
            Alterar
          </button>
        )}
      </div>
      {status.level !== "ok" && (
        <p className="mt-2 flex items-center gap-2 text-sm font-strong text-fg">
          <ThemedIcon
            emoji={status.level === "over" ? "🚨" : "⚠️"}
            icon={status.level === "over" ? CircleAlert : TriangleAlert}
            iconClassName={`h-4 w-4 shrink-0 ${status.level === "over" ? "text-danger" : "text-warning"}`}
          />
          {status.level === "over" ? t("Passou o orçamento deste mês") : "Atenção: o orçamento está quase gasto"}
        </p>
      )}
    </div>
  );
}
