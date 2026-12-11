"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CircleCheck, ShoppingBag } from "lucide-react";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { SECTIONS, sectionOf } from "@/lib/catalog";
import { formatEuro } from "@/lib/format";
import { t } from "@/lib/i18n";
import { computeTotals } from "@/lib/totals";
import StoreBadge from "@/components/stores/StoreBadge";
import ItemRow from "./ItemRow";

/**
 * Bloco de itens de um mercado: cabeçalho com subtotal + itens (riscados vão para o fim).
 * bySection: arruma os itens por secção da loja (frutas, padaria, talho…), pela ordem em que
 * se percorre o supermercado; os riscados ficam no fim, em "No carrinho".
 * noPreference: itens "sem preferência" (de qualquer lista da família) que podem ser comprados
 *   neste mercado — aparecem na sua secção, com destaque; arrastar para a esquerda traz o item para esta compra.
 * Gestos de cada item: ver ItemRow (direita apaga, esquerda carrinho, círculo = prioritário).
 */
export default function StoreGroup({
  store,
  items,
  showHeader = true,
  showStoreOnItems = false,
  bySection = false,
  storesById,
  onToggle,
  onPriority,
  onOpen,
  onDelete,
  onCheckout,
  noPreference = [],
  currentListId,
  onTakeHere,
  onOpenNoPreference,
  onDeleteNoPreference,
  onPriorityNoPreference,
  highlightId = null,
}) {
  const totals = computeTotals(items);
  const sorted = [...items].sort((a, b) => Number(a.checked) - Number(b.checked));

  // Marca branca: o logótipo do mercado do item ao lado do nome.
  const brandOf = (item) =>
    item.storeBrand && item.storeId != null ? (store?.id === item.storeId ? store : storesById?.(item.storeId)) : null;

  const renderItem = (item) => (
    <ItemRow
      key={item.id}
      item={item}
      store={storesById?.(item.storeId)}
      showStore={showStoreOnItems}
      brandStore={brandOf(item)}
      highlighted={highlightId != null && String(item.id) === String(highlightId)}
      onToggle={onToggle}
      onPriority={onPriority}
      onSwipeCart={onToggle}
      onOpen={onOpen}
      onDelete={onDelete}
    />
  );

  const renderNoPreference = (item) => (
    <ItemRow
      key={`sem-preferencia-${item.id}`}
      item={item}
      noPreference
      origin={String(item.listId) !== String(currentListId) ? item.listName : null}
      onToggle={onTakeHere}
      onSwipeCart={onTakeHere}
      onPriority={onPriorityNoPreference}
      onOpen={onOpenNoPreference}
      onDelete={onDeleteNoPreference}
    />
  );
  // Os "sem preferência" ficam misturados com os do mercado (na sua secção), mas com destaque.
  const noPreferenceIds = new Set(noPreference.map((i) => i.id));
  const render = (item) => (noPreferenceIds.has(item.id) ? renderNoPreference(item) : renderItem(item));

  // Prioritários (⭐) primeiro, em cada secção.
  const open = [...sorted.filter((i) => !i.checked), ...noPreference];
  const toBuy = [...open.filter((i) => i.priority), ...open.filter((i) => !i.priority)];
  const inCart = sorted.filter((i) => i.checked);
  let rows = [...toBuy.map(render), ...inCart.map(renderItem)];
  if (bySection) {
    const sections = groupBySection(toBuy);
    // Com uma só secção, os títulos não ajudam: fica a lista simples.
    if (sections.length > 1) {
      rows = [
        ...sections.flatMap(({ section, items: sectionItems }) => [
          <SectionTitle key={`secao-${section.id}`} emoji={section.emoji} icon={section.icon} name={t(section.name)} />,
          ...sectionItems.map(render),
        ]),
        ...(inCart.length
          ? [<SectionTitle key="secao-carrinho" emoji="✅" icon={CircleCheck} name="No carrinho" />, ...inCart.map(renderItem)]
          : []),
      ];
    }
  }

  return (
    <motion.section layout className="space-y-2">
      {showHeader && (
        <div className="flex items-center gap-2.5 px-1 pt-2">
          <StoreBadge store={store} size={30} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate heading text-lg leading-tight">{store.name}</h2>
            <p className="text-xs font-meta text-fg-3">
              {totals.checked} de {totals.count} no carrinho
              {totals.estimate > 0 && (
                <>
                  {" "}
                  · {totals.estimated > 0 && "~"}
                  {formatEuro(totals.estimate)}
                </>
              )}
            </p>
          </div>
          <AnimatePresence>
            {totals.checked > 0 && onCheckout && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={() => onCheckout(store.id)}
                className="flex items-center gap-1.5 rounded-full bg-accent-fill px-3 py-1.5 text-xs font-strong text-on-accent shadow-soft"
              >
                <ShoppingBag className="h-3.5 w-3.5" strokeWidth={2.6} />
                Finalizar
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}
      <ul className="space-y-2">
        <AnimatePresence initial={false}>{rows}</AnimatePresence>
      </ul>
    </motion.section>
  );
}

function SectionTitle({ emoji, icon, name }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex items-center gap-1.5 px-1 pt-2 text-xs font-strong tracking-wide text-fg-3 uppercase"
    >
      <ThemedIcon emoji={emoji} icon={icon} iconClassName="h-3.5 w-3.5" />
      {name}
    </motion.li>
  );
}

/** Itens agrupados por secção, pela ordem das secções na loja. */
function groupBySection(items) {
  const bySection = new Map();
  for (const item of items) {
    const section = sectionOf(item.name, item.category);
    if (!bySection.has(section.id)) bySection.set(section.id, { section, items: [] });
    bySection.get(section.id).items.push(item);
  }
  return SECTIONS.map((s) => bySection.get(s.id)).filter(Boolean);
}
