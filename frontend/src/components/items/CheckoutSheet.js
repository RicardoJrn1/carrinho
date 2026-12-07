"use client";

import { CircleAlert, Info, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import ThemedIcon from "@/components/ui/ThemedIcon";
import StoreBadge from "@/components/stores/StoreBadge";
import { budgetStatus } from "@/lib/budget";
import { formatEuro, formatQuantity, plural } from "@/lib/format";
import { computeTotals } from "@/lib/totals";

/**
 * Confirmação de "Finalizar compra": mostra o resumo dos itens riscados num mercado.
 * Ao confirmar, a compra vai para o histórico e os preços ficam guardados para a próxima vez.
 */
export default function CheckoutSheet({ store: openStore, items: openItems, onClose, onConfirm, monthlyBudget, spentThisMonth }) {
  // Guarda o último conteúdo para a animação de fecho.
  const [snapshot, setSnapshot] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (openStore) setSnapshot({ store: openStore, items: openItems });
  }, [openStore, openItems]);

  const store = snapshot?.store;
  const items = snapshot?.items || [];
  const totals = computeTotals(items);
  const withoutPrice = items.filter((i) => i.unitPrice == null).length;
  // Como fica o orçamento do mês depois desta compra.
  const after = budgetStatus(Number(spentThisMonth || 0) + totals.cart, monthlyBudget);

  const confirm = async () => {
    setBusy(true);
    await onConfirm(store.id);
    setBusy(false);
  };

  return (
    <BottomSheet open={Boolean(openStore)} onClose={onClose} title="Finalizar compra">
      {store && (
        <div className="space-y-4">
          <div
            className="flex items-center gap-3 rounded-card p-4 cartoon:bg-[var(--store)] moderno:border moderno:border-line moderno:bg-soft"
            style={{ "--store": store.color }}
          >
            <StoreBadge store={store} size={44} className="ring-4 ring-surface/60" />
            <div className="flex-1">
              <p className="heading text-lg">{store.name}</p>
              <p className="text-sm font-meta text-fg-2">{plural(items.length, "item", "itens")} no carrinho</p>
            </div>
            <p className="heading text-2xl tabular-nums">{formatEuro(totals.cart)}</p>
          </div>

          <ul className="divide-y divide-line rounded-control bg-soft px-4">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-2.5 text-sm font-meta">
                <span className="truncate">
                  {Number(i.quantity) !== 1 && <span className="text-fg-3">{formatQuantity(i.quantity)}× </span>}
                  {i.name}
                </span>
                <span className={`tabular-nums ${i.unitPrice == null ? "text-fg-3" : ""}`}>
                  {i.unitPrice != null ? formatEuro(i.lineTotal) : "sem preço"}
                </span>
              </li>
            ))}
          </ul>

          {withoutPrice > 0 && (
            <p className="flex gap-2 rounded-control bg-highlight p-3 text-sm font-meta text-fg-2">
              <ThemedIcon emoji="💡" icon={Info} iconClassName="mt-0.5 h-4 w-4 shrink-0" />
              <span>
              {withoutPrice} {withoutPrice === 1 ? "item não tem" : "itens não têm"} preço e não entram no total.
              Pode anotar antes de finalizar tocando no item.
              </span>
            </p>
          )}

          {after && (
            <p
              className={`flex gap-2 rounded-control p-3 text-sm text-fg ${
                after.level === "over" ? "bg-danger-soft" : after.level === "warning" ? "bg-warning-soft" : "bg-soft"
              }`}
            >
              {after.level !== "ok" && (
                <ThemedIcon
                  emoji={after.level === "over" ? "🚨" : "⚠️"}
                  icon={after.level === "over" ? CircleAlert : TriangleAlert}
                  iconClassName={`mt-0.5 h-4 w-4 shrink-0 ${after.level === "over" ? "text-danger" : "text-warning"}`}
                />
              )}
              <span>
                {after.level === "over" ? (
                  <>
                    Com esta compra, o mês fica em <strong className="font-strong">{formatEuro(after.spent)}</strong>:{" "}
                    {formatEuro(-after.remaining)} acima do orçamento ({formatEuro(after.budget)}).
                  </>
                ) : (
                  <>
                    Com esta compra, o mês fica em <strong className="font-strong">{formatEuro(after.spent)}</strong> de{" "}
                    {formatEuro(after.budget)} ({after.pct}%).
                  </>
                )}
              </span>
            </p>
          )}

          <p className="text-sm text-fg-2">
            Os itens saem da lista e a compra fica no histórico. Os preços ficam guardados para estimar a próxima ida.
          </p>

          <Button variant="accent" size="lg" className="w-full" loading={busy} onClick={confirm}>
            Guardar compra · {formatEuro(totals.cart)}
          </Button>
        </div>
      )}
    </BottomSheet>
  );
}
