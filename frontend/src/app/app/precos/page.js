"use client";

import { motion } from "framer-motion";
import { Check, Search, Tags } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import StoreBadge from "@/components/stores/StoreBadge";
import EmptyState from "@/components/ui/EmptyState";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { PageLoader } from "@/components/ui/Spinner";
import { usePrices, usePriceSettings, useStores } from "@/hooks/useApi";
import { formatEuro, formatShortDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { findStore } from "@/lib/stores";
import { comparableByBase, formatPack } from "@/lib/unitPrice";

/** Todos os produtos com preço (o servidor aceita até 500), para a vista de um mercado não ficar cortada. */
const MAX_PRODUCTS = 500;

/**
 * Preços de cada produto:
 *  - "Estimados": iguais para todos, mantidos por quem gere os preços;
 *  - "Da casa": os que a casa guardou (nas listas com "os nossos preços").
 * Filtro por mercado:
 *  - "Todos": compara cada produto entre mercados (o mais barato com ⭐);
 *  - um mercado: só os preços desse mercado, e se há mais barato noutro.
 */
export default function PricesPage() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("estimated");
  const [storeId, setStoreId] = useState(null); // null = todos os mercados
  const { data: products, isLoading } = usePrices(query, source, MAX_PRODUCTS);
  const { data: stores = [] } = useStores();
  const { data: settings } = usePriceSettings();

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text), 250);
    return () => clearTimeout(timer);
  }, [text]);

  // Quantos produtos têm preço em cada mercado (para os filtros), pela ordem dos mercados.
  const storeCounts = useMemo(() => {
    const counts = new Map();
    for (const p of products ?? []) {
      for (const price of p.prices) {
        if (price.storeId != null) counts.set(price.storeId, (counts.get(price.storeId) || 0) + 1);
      }
    }
    return counts;
  }, [products]);
  const filterStores = useMemo(() => {
    const known = stores.filter((s) => storeCounts.has(s.id) || s.id === storeId);
    const unknown = [...storeCounts.keys()].filter((id) => !stores.some((s) => s.id === id)).map((id) => findStore(stores, id));
    return [...known, ...unknown];
  }, [stores, storeCounts, storeId]);

  // Vista de um mercado: os produtos com preço lá, por ordem alfabética.
  const storeRows = useMemo(() => {
    if (storeId == null || !products) return [];
    return products
      .map((p) => ({ product: p, price: p.prices.find((pr) => pr.storeId === storeId) }))
      .filter((row) => row.price)
      .sort((a, b) => a.product.name.localeCompare(b.product.name, "pt"));
  }, [products, storeId]);

  const changeSource = (value) => {
    setSource(value);
    setStoreId(null);
  };
  const selectedStore = storeId != null ? findStore(stores, storeId) : null;

  return (
    <>
      <PageHeader subtitle="Onde fica mais barato?" title="Preços" />

      <div className="mb-2 grid grid-cols-2 gap-1 rounded-control bg-soft p-1" role="radiogroup" aria-label={t("Que preços")}>
        {[
          { value: "estimated", label: "Estimados" },
          { value: "own", label: "Da casa" },
        ].map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={source === o.value}
            onClick={() => changeSource(o.value)}
            className={`h-10 rounded-control text-sm font-strong transition-colors
              ${source === o.value ? "bg-surface text-fg shadow-soft" : "text-fg-3 hover:text-fg-2"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className="mb-4 px-1 text-xs text-fg-3">
        {source === "estimated"
          ? settings?.manager
            ? t("Iguais para todos e atualizados pelo administrador. Os preços que anotar nas listas com preços estimados atualizam estes.")
            : "Iguais para todos e atualizados pelo administrador."
          : t("Os que a vossa casa guardou, nas listas com 'os nossos preços'.")}
      </p>

      <label className="mb-4 flex items-center gap-2 rounded-card bg-surface px-4 shadow-soft ring-1 cartoon:ring-2 ring-line focus-within:ring-focus">
        <Search className="h-5 w-5 text-fg-3" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("Procurar produto…")}
          className="h-12 flex-1 bg-transparent font-meta outline-none placeholder:font-normal placeholder:text-fg-3"
          aria-label={t("Procurar produto")}
        />
      </label>

      {filterStores.length > 0 && (
        <div
          role="radiogroup"
          aria-label="Mercado"
          className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"
        >
          <FilterChip selected={storeId == null} onClick={() => setStoreId(null)}>
            Todos
          </FilterChip>
          {filterStores.map((s) => (
            <FilterChip key={s.id} selected={storeId === s.id} onClick={() => setStoreId(s.id)}>
              <StoreBadge store={s} size={22} />
              {s.name}
              <span className={`tabular-nums ${storeId === s.id ? "opacity-80" : "text-fg-3"}`}>{storeCounts.get(s.id) ?? 0}</span>
            </FilterChip>
          ))}
        </div>
      )}

      {isLoading && !products ? (
        <PageLoader />
      ) : !products?.length ? (
        <EmptyState
          emoji="🏷️"
          icon={Tags}
          title={query ? "Nada encontrado" : "Sem preços ainda"}
          text={
            query
              ? "Não há preços deste produto."
              : source === "estimated"
                ? "Ainda não há preços estimados."
                : t("Nas listas com 'os nossos preços', cada preço que anotar fica guardado por mercado e aparece aqui.")
          }
        />
      ) : selectedStore ? (
        storeRows.length === 0 ? (
          <EmptyState emoji="🏷️" icon={Tags} title={`Sem preços no ${selectedStore.name}`} text="Escolha outro mercado ou 'Todos'." />
        ) : (
          <StorePrices store={selectedStore} rows={storeRows} stores={stores} />
        )
      ) : (
        <ul className="space-y-3">
          {products.map((p, i) => (
            <motion.li
              key={p.key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 12) * 0.03 }}
              className="rounded-card bg-surface p-4 shadow-soft ring-1 ring-line/60"
            >
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <p className="truncate heading text-lg">{p.name}</p>
                <p className="shrink-0 text-xs font-meta text-fg-3">{formatShortDate(p.lastBoughtAt)}</p>
              </div>
              <ul className="flex flex-wrap gap-2">
                {sortPrices(p.prices).map((price) => {
                  const store = findStore(stores, price.storeId);
                  const cheapest = p.cheapestStoreId != null && price.storeId === p.cheapestStoreId;
                  return (
                    <li
                      key={price.storeId ?? "none"}
                      className={`flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm font-strong
                        ${cheapest ? "bg-accent-soft ring-1 ring-accent/40" : "bg-soft"}`}
                    >
                      <StoreBadge store={store} size={24} />
                      <span className="text-fg-2">
                        {store.name}
                        {price.storeBrand && <span className="font-meta text-fg-3"> · {t("marca branca")}</span>}
                      </span>
                      <PriceText price={price} />
                      {cheapest && (
                        <span aria-label="Mais barato" className="inline-flex">
                          <ThemedIcon emoji="⭐" icon={Check} iconClassName="h-3.5 w-3.5 text-accent" />
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </motion.li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Os preços de um mercado: um por linha, e onde fica mais barato quando não é aqui. */
function StorePrices({ store, rows, stores }) {
  return (
    <section className="overflow-hidden rounded-card bg-surface shadow-soft ring-1 ring-line/60">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <StoreBadge store={store} size={32} />
        <h2 className="min-w-0 flex-1 truncate heading text-lg">{store.name}</h2>
        <span className="shrink-0 text-xs font-meta text-fg-3">
          {rows.length} {rows.length === 1 ? "produto" : "produtos"}
        </span>
      </header>
      <ul className="divide-y divide-line">
        {rows.map(({ product, price }) => {
          const best = sortPrices(product.prices)[0];
          const cheapestHere = product.prices.length > 1 && product.cheapestStoreId === store.id;
          const cheaperElsewhere = product.cheapestStoreId != null && product.cheapestStoreId !== store.id && best;
          return (
            <li key={product.key} className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-strong">
                  {product.name}
                  {price.storeBrand && <span className="font-meta text-fg-3"> · {t("marca branca")}</span>}
                </span>
                <span className="block truncate text-xs text-fg-3">
                  {cheapestHere ? (
                    <span className="font-strong text-accent">Mais barato aqui</span>
                  ) : cheaperElsewhere ? (
                    <>
                      Mais barato no {findStore(stores, best.storeId).name}: <PriceText price={best} plain />
                    </>
                  ) : (
                    formatShortDate(price.recordedAt ?? product.lastBoughtAt)
                  )}
                </span>
              </span>
              <span className="shrink-0 text-right text-sm font-strong">
                <PriceText price={price} />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Preço com a unidade e, se houver, a embalagem e o preço por kg/L. plain: sem a embalagem. */
function PriceText({ price, plain = false }) {
  return (
    <span className="tabular-nums">
      {formatEuro(price.unitPrice)}
      {price.unit && price.unit !== "un" && <span className="text-fg-3">/{price.unit}</span>}
      {!plain && price.packSize != null && (
        <span className="font-meta text-fg-3">
          {" "}
          · {formatPack(price.packSize, price.packUnit)} · {formatEuro(price.pricePerBase)}/{price.baseUnit}
        </span>
      )}
    </span>
  );
}

function FilterChip({ selected, onClick, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full text-sm font-strong transition-colors
        ${selected ? "bg-primary text-on-primary" : "border border-line bg-surface text-fg-2 hover:bg-soft"}
        ${typeof children === "string" ? "px-4" : "pr-3.5 pl-1.5"}`}
    >
      {children}
    </button>
  );
}

/** Do mais barato para o mais caro: por kg/L se todos o tiverem (embalagens diferentes), senão pelo preço. */
function sortPrices(prices) {
  const key = comparableByBase(prices) ? "pricePerBase" : "unitPrice";
  return [...prices].sort((a, b) => Number(a[key]) - Number(b[key]));
}
