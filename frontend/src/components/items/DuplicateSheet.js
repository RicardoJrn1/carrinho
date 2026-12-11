"use client";

import { ArrowRightLeft, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import StoreBadge from "@/components/stores/StoreBadge";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { usePrices } from "@/hooks/useApi";
import { formatEuro, formatQuantity } from "@/lib/format";
import { t } from "@/lib/i18n";
import { findStore } from "@/lib/stores";
import { normalizeName } from "@/lib/text";
import { comparableByBase, formatPack } from "@/lib/unitPrice";

/**
 * Aviso antes de adicionar um produto que já está numa lista da família
 * (ex.: "Arroz" no Pingo Doce e agora no Continente).
 *  - mostra onde já está e compara o último preço pago em cada mercado;
 *  - permite adicionar mesmo assim, ou tirar do outro mercado e adicionar aqui.
 *
 * duplicate: { name, targetStoreId, listId, matches: [{ id, name, quantity, unit, storeId, checked, listId, listName }] }
 */
export default function DuplicateSheet({ duplicate: open, stores, priceSource = "mixed", onConfirm, onMove, onCancel }) {
  // Guarda o último aviso para o conteúdo não desaparecer durante a animação de fecho.
  const [data, setData] = useState(null);
  useEffect(() => {
    if (open) setData(open);
  }, [open]);

  const target = data ? findStore(stores, data.targetStoreId) : null;
  const elsewhere = data ? data.matches.filter((m) => (m.storeId ?? null) !== (data.targetStoreId ?? null)) : [];
  const inOtherStore = elsewhere.length > 0;
  const otherStores = [...new Set(elsewhere.map((m) => m.storeId ?? null))].map((id) => findStore(stores, id));

  const targetName = target?.id != null ? `o ${target.name}` : "esta lista";
  const moveLabel =
    otherStores.length === 1 ? `Mover do ${otherStores[0].name} para ${targetName}` : `Mover para ${targetName}`;

  return (
    <BottomSheet open={Boolean(open)} onClose={onCancel} title={inOtherStore ? t("Já está noutro mercado") : "Já está na lista"}>
      {data && (
        <div className="space-y-4">
          <p className="flex gap-2.5 rounded-control bg-highlight p-3 text-sm text-fg-2">
            <ThemedIcon emoji="⚠️" icon={TriangleAlert} iconClassName="mt-0.5 h-4 w-4 shrink-0 text-fg" />
            <span>
              <strong className="font-strong text-fg">{`'${data.name}'`}</strong>{" "}
              {data.matches.length === 1 ? "já está na lista de compras:" : `já aparece ${data.matches.length} vezes:`}
            </span>
          </p>

          <ul className="divide-y divide-line overflow-hidden rounded-control border border-line bg-surface">
            {data.matches.map((m) => {
              const store = findStore(stores, m.storeId);
              const details = [
                m.listId !== data.listId ? `Lista '${m.listName}'` : "Nesta lista",
                `${formatQuantity(m.quantity)} ${m.unit || "un"}`,
                m.checked ? "já no carrinho" : null,
              ].filter(Boolean);
              return (
                <li key={m.id} className="flex items-center gap-3 px-3 py-2.5">
                  <StoreBadge store={store} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-strong">{store.name}</p>
                    <p className="truncate text-xs text-fg-3">{details.join(" · ")}</p>
                  </div>
                </li>
              );
            })}
          </ul>

          <PriceComparison
            priceSource={priceSource}
            name={data.name}
            storeIds={[data.targetStoreId, ...data.matches.map((m) => m.storeId)]}
            stores={stores}
          />

          <div className="space-y-2 pt-1">
            {inOtherStore && (
              <Button className="w-full" onClick={onMove}>
                <ArrowRightLeft className="h-4 w-4" />
                {moveLabel}
              </Button>
            )}
            <Button variant={inOtherStore ? "soft" : "primary"} className="w-full" onClick={onConfirm}>
              {inOtherStore ? (otherStores.length === 1 ? "Ficar nos dois mercados" : "Adicionar também aqui") : "Adicionar outra vez"}
            </Button>
            <Button variant="ghost" className="w-full" onClick={onCancel}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}

/**
 * Último preço anotado em cada mercado envolvido (guardado ao escrever o preço num item)
 * e quanto se poupa no mais barato. Não aparece se ainda não houver preços.
 */
function PriceComparison({ name, storeIds, stores, priceSource }) {
  const { data: products } = usePrices(name, priceSource);
  const key = normalizeName(name);
  const product = products?.find((p) => p.key === key);
  const ids = [...new Set(storeIds.filter((id) => id != null))];
  if (!product || ids.length === 0) return null;

  const found = ids.map((id) => ({ store: findStore(stores, id), price: product.prices.find((p) => p.storeId === id) }));
  // Embalagens diferentes (com tamanho conhecido): compara o preço por kg/L.
  const byBase = comparableByBase(found.filter((r) => r.price).map((r) => r.price));
  const ref = (r) => (r.price ? Number(byBase ? r.price.pricePerBase : r.price.unitPrice) : Infinity);
  const rows = found.sort((a, b) => ref(a) - ref(b));
  const priced = rows.filter((r) => r.price);
  if (priced.length === 0) return null;

  const cheapest = priced[0];
  const priciest = priced[priced.length - 1];
  const diff = priced.length > 1 ? ref(priciest) - ref(cheapest) : 0;
  const pct = diff > 0 ? Math.round((diff / ref(priciest)) * 100) : 0;
  const per = byBase ? `/${cheapest.price.baseUnit}` : "";

  return (
    <section className="rounded-control border border-line bg-surface p-3">
      <p className="mb-2 text-xs font-strong tracking-wide text-fg-3 uppercase">Último preço</p>
      <ul className="space-y-1.5">
        {rows.map(({ store, price }) => {
          const best = price && priced.length > 1 && store.id === cheapest.store.id && diff > 0;
          return (
            <li key={store.id} className="flex items-center gap-2.5 text-sm">
              <StoreBadge store={store} size={22} />
              <span className="flex-1 truncate font-meta">
                {store.name}
                {price?.packSize != null && (
                  <span className="text-xs text-fg-3"> · {formatPack(price.packSize, price.packUnit)}</span>
                )}
              </span>
              {best && (
                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-strong text-accent">Mais barato</span>
              )}
              <span className={`text-right tabular-nums ${price ? "font-strong" : "text-fg-3"}`}>
                {price ? `${formatEuro(price.unitPrice)}${price.unit && price.unit !== "un" ? `/${price.unit}` : ""}` : "sem preço"}
                {byBase && price && (
                  <span className="block text-[11px] font-normal text-fg-3">
                    {formatEuro(price.pricePerBase)}
                    {per}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {diff > 0 && (
        <p className="mt-2.5 border-t border-line pt-2.5 text-sm text-fg-2">
          No <strong className="font-strong text-fg">{cheapest.store.name}</strong> fica{" "}
          <strong className="font-strong text-accent">
            {formatEuro(diff)}
            {per} mais barato
          </strong>{" "}
          ({pct}%) do que no{" "}
          {priciest.store.name}.
        </p>
      )}
    </section>
  );
}
