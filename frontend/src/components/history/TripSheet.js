"use client";

import BottomSheet from "@/components/ui/BottomSheet";
import Spinner from "@/components/ui/Spinner";
import StoreBadge from "@/components/stores/StoreBadge";
import { useTrip } from "@/hooks/useApi";
import { formatEuro, formatLongDate, formatQuantity } from "@/lib/format";

/** Detalhe de uma compra passada (talão). */
export default function TripSheet({ tripId, store, onClose }) {
  const { data: trip } = useTrip(tripId);

  return (
    <BottomSheet open={Boolean(tripId)} onClose={onClose} title="Talão da compra">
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
          <div className="flex items-baseline justify-between rounded-control bg-accent-soft px-4 py-3">
            <span className="font-strong">Total</span>
            <span className="heading text-2xl">{formatEuro(trip.total)}</span>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
