"use client";

import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { useSWRConfig } from "swr";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import MoneyInput, { toCents } from "@/components/ui/MoneyInput";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import StoreBadge from "@/components/stores/StoreBadge";
import { useTrip } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { DONATIONS } from "@/lib/budget";
import { formatEuro, formatLongDate, formatQuantity, roundCents } from "@/lib/format";
import { t } from "@/lib/i18n";

/** Detalhe de uma compra passada (talão). O valor das compras e a doação podem ser corrigidos. */
export default function TripSheet({ tripId, store, onClose }) {
  const { data: trip, mutate } = useTrip(tripId);
  const { mutate: globalMutate } = useSWRConfig();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [amountCents, setAmountCents] = useState(null);
  const [donationCents, setDonationCents] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setEditing(false), [tripId]);

  const amount = trip ? Number(trip.amount ?? trip.total) : 0;
  const itemsTotal = trip ? Number(trip.itemsTotal ?? amount) : 0;
  const donation = trip?.donation != null ? Number(trip.donation) : 0;
  const corrected = trip && roundCents(amount) !== roundCents(itemsTotal);

  const startEditing = () => {
    setAmountCents(toCents(amount));
    setDonationCents(toCents(donation));
    setEditing(true);
  };

  const saveCorrection = async () => {
    setBusy(true);
    try {
      const updated = await api(`/api/trips/${tripId}`, {
        method: "PATCH",
        body: { amount: (amountCents ?? 0) / 100, donation: (donationCents ?? 0) / 100 },
      });
      mutate(updated, { revalidate: false });
      globalMutate((key) => typeof key === "string" && /^\/api\/(trips|stats)/.test(key));
      setEditing(false);
      toast(`Compra corrigida · ${formatEuro(updated.total)}`);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet open={Boolean(tripId)} onClose={onClose} title={t("Talão da compra")}>
      {!trip ? (
        <div className="flex justify-center py-10 text-fg-3">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            {store && <StoreBadge store={store} size={44} />}
            <div className="flex-1">
              <p className="heading text-lg">{store?.name}</p>
              <p className="text-sm font-meta text-fg-3 first-letter:uppercase">
                {formatLongDate(trip.purchasedAt)}
                {trip.userName && ` · ${trip.userName}`}
              </p>
            </div>
          </div>
          <ul className="divide-y divide-dashed divide-line rounded-control bg-soft px-4 font-meta">
            {trip.items.map((i, idx) => (
              <li key={idx} className="flex justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0 truncate">
                  {Number(i.quantity) !== 1 && (
                    <span className="text-fg-3">
                      {formatQuantity(i.quantity)}
                      {i.unit && i.unit !== "un" ? ` ${i.unit}` : "×"}{" "}
                    </span>
                  )}
                  {i.name}
                </span>
                <span className="tabular-nums">{i.lineTotal != null ? formatEuro(i.lineTotal) : "—"}</span>
              </li>
            ))}
          </ul>

          {editing ? (
            <section className="space-y-4 rounded-control border border-line p-3.5">
              <MoneyInput
                label={t("Valor das compras (talão)")}
                value={amountCents}
                onChange={(v) => setAmountCents(v ?? 0)}
                hint={`Soma dos itens: ${formatEuro(itemsTotal)}`}
              />
              <div>
                <p className="mb-2 text-sm font-strong text-fg-2">{t("Doação na caixa")}</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("Doação na caixa")}>
                  {[0, ...DONATIONS].map((cents) => (
                    <button
                      key={cents}
                      type="button"
                      role="radio"
                      aria-checked={(donationCents ?? 0) === cents}
                      onClick={() => setDonationCents(cents)}
                      className={`h-9 min-w-14 rounded-full border px-3.5 text-sm font-strong tabular-nums transition-colors ${
                        (donationCents ?? 0) === cents ? "border-focus bg-selected text-fg" : "border-line bg-surface text-fg-2"
                      }`}
                    >
                      {cents === 0 ? "Nenhuma" : formatEuro(cents / 100)}
                    </button>
                  ))}
                </div>
                <MoneyInput
                  className="mt-2"
                  label="Valor da doação"
                  value={donationCents || null}
                  onChange={(v) => setDonationCents(v ?? 0)}
                />
              </div>
              <div className="flex gap-2">
                <Button variant="soft" className="flex-1" onClick={() => setEditing(false)}>
                  Cancelar
                </Button>
                <Button className="flex-1" loading={busy} onClick={saveCorrection}>
                  {t("Guardar · {total}", { total: formatEuro(roundCents(((amountCents ?? 0) + (donationCents ?? 0)) / 100)) })}
                </Button>
              </div>
            </section>
          ) : (
            <>
              {(corrected || donation > 0) && (
                <dl className="space-y-1.5 px-1 text-sm font-meta text-fg-2">
                  {corrected && (
                    <>
                      <Row label="Soma dos itens" value={formatEuro(itemsTotal)} />
                      <Row label={t("Valor no talão (corrigido)")} value={formatEuro(amount)} />
                    </>
                  )}
                  {donation > 0 && <Row label="Doação" value={formatEuro(donation)} />}
                </dl>
              )}
              <div className="flex items-baseline justify-between rounded-control bg-accent-soft px-4 py-3">
                <span className="font-strong">Total</span>
                <span className="heading text-2xl">{formatEuro(trip.total)}</span>
              </div>
              <button
                type="button"
                onClick={startEditing}
                className="mx-auto flex items-center gap-1.5 text-sm font-strong text-fg-2 underline-offset-4 hover:underline"
              >
                <Pencil className="h-3.5 w-3.5" /> Corrigir valor ou doação
              </button>
            </>
          )}
        </div>
      )}
    </BottomSheet>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd className="tabular-nums text-fg">{value}</dd>
    </div>
  );
}
