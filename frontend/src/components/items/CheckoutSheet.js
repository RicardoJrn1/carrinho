"use client";

import { CircleAlert, Info, Pencil, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import MoneyInput, { toCents } from "@/components/ui/MoneyInput";
import ThemedIcon from "@/components/ui/ThemedIcon";
import StoreBadge from "@/components/stores/StoreBadge";
import { budgetStatus, DONATIONS } from "@/lib/budget";
import { formatEuro, formatQuantity, plural, roundCents } from "@/lib/format";
import { t } from "@/lib/i18n";
import { computeTotals } from "@/lib/totals";

/**
 * Confirmação de "Finalizar compra": mostra o resumo dos itens riscados num mercado.
 * O valor das compras pode ser corrigido (ex.: o talão diz outro valor) e pode juntar-se uma doação.
 * Ao confirmar, a compra vai para o histórico e os preços ficam guardados para a próxima vez.
 * onConfirm(storeId, { amount, donation }) — amount só vai se foi corrigido.
 */
export default function CheckoutSheet({ store: openStore, items: openItems, onClose, onConfirm, monthlyBudget, spentThisMonth }) {
  // Guarda o último conteúdo para a animação de fecho.
  const [snapshot, setSnapshot] = useState(null);
  const [busy, setBusy] = useState(false);
  const [amountCents, setAmountCents] = useState(null); // valor corrigido (null = a soma dos itens)
  const [editingAmount, setEditingAmount] = useState(false);
  const [donationCents, setDonationCents] = useState(null); // null = sem doação

  useEffect(() => {
    if (openStore) setSnapshot({ store: openStore, items: openItems });
  }, [openStore, openItems]);

  // Cada vez que abre: valores da soma, sem doação.
  const storeId = openStore?.id;
  const isOpen = Boolean(openStore);
  useEffect(() => {
    if (!isOpen) return;
    setAmountCents(null);
    setEditingAmount(false);
    setDonationCents(null);
  }, [isOpen, storeId]);

  const store = snapshot?.store;
  const items = snapshot?.items || [];
  const totals = computeTotals(items);
  const withoutPrice = items.filter((i) => i.unitPrice == null).length;
  const corrected = amountCents != null && amountCents !== toCents(totals.cart);
  const amount = amountCents != null ? amountCents / 100 : totals.cart;
  const donation = donationCents ? donationCents / 100 : 0;
  const final = roundCents(amount + donation);
  // Como fica o orçamento do mês depois desta compra.
  const after = budgetStatus(Number(spentThisMonth || 0) + final, monthlyBudget);

  const confirm = async () => {
    setBusy(true);
    await onConfirm(store.id, { amount: corrected ? amount : undefined, donation: donation || undefined });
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
            <p className="heading text-2xl tabular-nums">{formatEuro(final)}</p>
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

          <section className="space-y-4 rounded-control border border-line p-3.5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-strong text-fg-2">Valor das compras</span>
                {!editingAmount && (
                  <span className="flex items-center gap-2">
                    <span className="font-strong tabular-nums">{formatEuro(amount)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAmountCents(toCents(amount));
                        setEditingAmount(true);
                      }}
                      className="flex h-8 items-center gap-1 rounded-full bg-soft px-2.5 text-xs font-strong text-fg-2 hover:bg-subtle"
                    >
                      <Pencil className="h-3 w-3" /> Corrigir
                    </button>
                  </span>
                )}
              </div>
              {editingAmount && (
                <MoneyInput
                  className="mt-2"
                  label={t("Valor no talão")}
                  aria-label="Valor das compras"
                  value={amountCents}
                  onChange={(v) => setAmountCents(v ?? 0)}
                  autoFocus
                />
              )}
              {corrected && (
                <p className="mt-1.5 text-xs text-fg-3">
                  Soma dos itens: {formatEuro(totals.cart)} · diferença: {amount > totals.cart ? "+" : "−"}
                  {formatEuro(Math.abs(roundCents(amount - totals.cart)))}
                </p>
              )}
            </div>

            <div>
              <p className="mb-2 text-sm font-strong text-fg-2">{t("Doação na caixa")}</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("Doação na caixa")}>
                {[null, ...DONATIONS].map((cents) => (
                  <DonationChip key={cents ?? "nenhuma"} selected={donationCents === cents} onClick={() => setDonationCents(cents)}>
                    {cents == null ? "Nenhuma" : formatEuro(cents / 100)}
                  </DonationChip>
                ))}
                <DonationChip
                  selected={donationCents != null && !DONATIONS.includes(donationCents)}
                  onClick={() => setDonationCents((v) => (v != null && !DONATIONS.includes(v) ? v : 0))}
                >
                  Outro
                </DonationChip>
              </div>
              {donationCents != null && !DONATIONS.includes(donationCents) && (
                <MoneyInput
                  className="mt-2"
                  label="Valor da doação"
                  value={donationCents || null}
                  onChange={(v) => setDonationCents(v ?? 0)}
                  autoFocus
                />
              )}
            </div>

            {(corrected || donation > 0) && (
              <div className="flex items-baseline justify-between border-t border-line pt-3">
                <span className="font-strong">Total pago</span>
                <span className="heading text-xl tabular-nums">{formatEuro(final)}</span>
              </div>
            )}
          </section>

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
            {t("Os itens saem da lista e a compra fica no histórico. Os preços ficam guardados para estimar a próxima ida.")}
          </p>

          <Button variant="accent" size="lg" className="w-full" loading={busy} onClick={confirm}>
            {t("Guardar compra · {total}", { total: formatEuro(final) })}
          </Button>
        </div>
      )}
    </BottomSheet>
  );
}

function DonationChip({ selected, onClick, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`h-9 min-w-14 rounded-full border px-3.5 text-sm font-strong tabular-nums transition-colors
        ${selected ? "border-focus bg-selected text-fg" : "border-line bg-surface text-fg-2 hover:bg-soft"}`}
    >
      {children}
    </button>
  );
}
