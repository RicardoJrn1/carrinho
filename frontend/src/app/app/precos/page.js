"use client";

import { motion } from "framer-motion";
import { Check, Search, Tags } from "lucide-react";
import { useEffect, useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import StoreBadge from "@/components/stores/StoreBadge";
import EmptyState from "@/components/ui/EmptyState";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { PageLoader } from "@/components/ui/Spinner";
import { usePrices, usePriceSettings, useStores } from "@/hooks/useApi";
import { capitalize, formatEuro, formatShortDate, joinNames } from "@/lib/format";
import { findStore } from "@/lib/stores";
import { comparableByBase, formatPack } from "@/lib/unitPrice";

/**
 * Comparação de preços de cada produto entre mercados:
 *  - "Estimados": iguais para todos, mantidos por quem gere os preços;
 *  - "Da casa": os que a casa guardou (nas listas com "os nossos preços").
 */
export default function PricesPage() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("estimated");
  const { data: products, isLoading } = usePrices(query, source);
  const { data: stores = [] } = useStores();
  const { data: settings } = usePriceSettings();
  const managers = settings?.managers?.length ? joinNames(settings.managers.map(capitalize)) : "quem gere os preços";

  useEffect(() => {
    const t = setTimeout(() => setQuery(text), 250);
    return () => clearTimeout(t);
  }, [text]);

  return (
    <>
      <PageHeader subtitle="Onde fica mais barato?" title="Preços" />

      <div className="mb-2 grid grid-cols-2 gap-1 rounded-control bg-soft p-1" role="radiogroup" aria-label="Que preços">
        {[
          { value: "estimated", label: "Estimados" },
          { value: "own", label: "Da casa" },
        ].map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={source === o.value}
            onClick={() => setSource(o.value)}
            className={`h-10 rounded-control text-sm font-strong transition-colors
              ${source === o.value ? "bg-surface text-fg shadow-soft" : "text-fg-3 hover:text-fg-2"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className="mb-4 px-1 text-xs text-fg-3">
        {source === "estimated"
          ? `Iguais para todos e atualizados por ${managers}.${settings?.manager ? " Os preços que anotar nas listas com preços estimados atualizam estes." : ""}`
          : "Os que a vossa casa guardou, nas listas com «os nossos preços»."}
      </p>

      <label className="mb-5 flex items-center gap-2 rounded-card bg-surface px-4 shadow-soft ring-1 cartoon:ring-2 ring-line focus-within:ring-focus">
        <Search className="h-5 w-5 text-fg-3" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Procurar produto…"
          className="h-12 flex-1 bg-transparent font-meta outline-none placeholder:font-normal placeholder:text-fg-3"
          aria-label="Procurar produto"
        />
      </label>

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
                : "Nas listas com «os nossos preços», cada preço que anotar fica guardado por mercado e aparece aqui."
          }
        />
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
                          {price.storeBrand && <span className="font-meta text-fg-3"> · marca branca</span>}
                        </span>
                        <span className="tabular-nums">
                          {formatEuro(price.unitPrice)}
                          {price.unit && price.unit !== "un" && <span className="text-fg-3">/{price.unit}</span>}
                          {price.packSize != null && (
                            <span className="font-meta text-fg-3">
                              {" "}
                              · {formatPack(price.packSize, price.packUnit)} · {formatEuro(price.pricePerBase)}/
                              {price.baseUnit}
                            </span>
                          )}
                        </span>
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

/** Do mais barato para o mais caro: por kg/L se todos o tiverem (embalagens diferentes), senão pelo preço. */
function sortPrices(prices) {
  const key = comparableByBase(prices) ? "pricePerBase" : "unitPrice";
  return [...prices].sort((a, b) => Number(a[key]) - Number(b[key]));
}
