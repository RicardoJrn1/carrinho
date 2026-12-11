"use client";

import { motion, useMotionValue, useTransform } from "framer-motion";
import { Check, Plus, ShoppingBasket, ShoppingCart, Star, Trash2, Undo2 } from "lucide-react";
import { useRef } from "react";
import { formatEuro, formatQuantity } from "@/lib/format";
import { t } from "@/lib/i18n";
import { formatPack, formatPerBase, pricePerBase } from "@/lib/unitPrice";
import StoreBadge from "@/components/stores/StoreBadge";

/** Arrastar pelo menos isto (ou um terço da largura do item, se for maior) faz a ação. */
const SWIPE_PX = 90;
const SWIPE_FRACTION = 0.33;
/** Um arrasto curto mas rápido (um "piparote") também conta. */
const FLICK_PX = 50;
const FLICK_SPEED = 600;

/**
 * Linha de um item da lista.
 *  - arrastar para a DIREITA apaga (com "Desfazer" no aviso);
 *  - arrastar para a ESQUERDA põe no carrinho (ou tira, se já está lá);
 *  - tocar no círculo marca como prioritário (essencial nesta compra: fica no topo, com ⭐);
 *    num item já no carrinho, o círculo (✓) tira-o do carrinho;
 *  - tocar no resto abre os detalhes (preço, mercado, quantidade).
 * brandStore: item de marca branca → o logótipo desse mercado aparece ao lado do nome.
 * noPreference: item "sem preferência" (de qualquer mercado) mostrado numa lista de mercado — fica
 *   destacado; origin = de que lista vem (se for de outra). Arrastar para a esquerda compra-o aqui.
 * onSwipeCart(item): arrastar para a esquerda; onPriority(item): círculo; onToggle(item): círculo de um
 *   item no carrinho (e o círculo de todos, se não houver onPriority).
 */
export default function ItemRow({
  item,
  store,
  showStore,
  brandStore,
  noPreference,
  origin,
  highlighted,
  onToggle,
  onPriority,
  onSwipeCart,
  onOpen,
  onDelete,
}) {
  const qty = Number(item.quantity) || 1;
  const pack = formatPack(item.packSize, item.packUnit);
  const showQty = qty !== 1 || item.unit || pack;

  const rowRef = useRef(null);
  const dragged = useRef(false); // o arrasto não pode terminar num toque (abrir o item)
  const x = useMotionValue(0);
  const deleteOpacity = useTransform(x, [0, 20, SWIPE_PX], [0, 0.55, 1]);
  const cartOpacity = useTransform(x, [-SWIPE_PX, -20, 0], [1, 0.55, 0]);
  const canDelete = Boolean(onDelete);
  const canCart = Boolean(onSwipeCart);

  const onDragEnd = (_, info) => {
    const dx = info.offset.x;
    const vx = info.velocity.x;
    const far = Math.max(SWIPE_PX, (rowRef.current?.offsetWidth ?? 0) * SWIPE_FRACTION);
    if (canDelete && (dx > far || (dx > FLICK_PX && vx > FLICK_SPEED))) {
      navigator.vibrate?.(15);
      onDelete(item);
    } else if (canCart && (dx < -far || (dx < -FLICK_PX && vx < -FLICK_SPEED))) {
      navigator.vibrate?.(15);
      onSwipeCart(item);
    }
    setTimeout(() => (dragged.current = false), 0);
  };

  const circle = item.checked ? onToggle : (onPriority ?? onToggle);
  const cartLabel = item.checked ? "Tirar do carrinho" : noPreference ? "Comprar aqui" : "No carrinho";

  return (
    <motion.li
      ref={rowRef}
      data-item-id={noPreference ? undefined : item.id}
      layout
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      // Esbatido enquanto não chega ao servidor (ex.: adicionado sem rede); pode-se usar na mesma.
      animate={{ opacity: item.pending ? 0.6 : 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      className="relative rounded-control"
    >
      {/* O que aparece por baixo ao arrastar: apagar (à esquerda) e carrinho (à direita). */}
      {canDelete && (
        <motion.div
          aria-hidden
          style={{ opacity: deleteOpacity }}
          className="absolute inset-0 flex items-center gap-2 rounded-control bg-danger pl-4 text-sm font-strong text-white"
        >
          <Trash2 className="h-5 w-5" />
          {t("Apagar")}
        </motion.div>
      )}
      {canCart && (
        <motion.div
          aria-hidden
          style={{ opacity: cartOpacity }}
          className="absolute inset-0 flex items-center justify-end gap-2 rounded-control bg-accent-fill pr-4 text-sm font-strong text-on-accent"
        >
          {cartLabel}
          {item.checked ? <Undo2 className="h-5 w-5" /> : <ShoppingCart className="h-5 w-5" />}
        </motion.div>
      )}

      <motion.div
        drag={canDelete || canCart ? "x" : false}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: canCart ? 0.9 : 0.04, right: canDelete ? 0.9 : 0.04 }}
        dragSnapToOrigin
        style={{ x }}
        onDragStart={() => (dragged.current = true)}
        onDragEnd={onDragEnd}
        onClickCapture={(e) => {
          if (dragged.current) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative flex select-none items-center gap-3 rounded-control px-3 py-2.5 transition-colors [-webkit-touch-callout:none]
          ${
            highlighted
              ? "bg-highlight shadow-soft ring-2 ring-focus" // vindo da pesquisa: «é este»
              : noPreference
                ? "border-2 border-dashed border-warning/60 bg-warning-soft"
                : item.checked
                  ? "bg-subtle"
                  : "bg-surface shadow-soft ring-1 ring-line/70"
          }`}
      >
        <motion.button
          type="button"
          whileTap={{ scale: 0.8 }}
          onClick={() => circle(item)}
          className={`flex h-7 w-7 cartoon:h-8 cartoon:w-8 shrink-0 items-center justify-center rounded-full border-2 cartoon:border-[2.5px] transition-colors
            ${
              item.checked
                ? "border-accent bg-accent-fill"
                : item.priority
                  ? "border-warning bg-warning"
                  : "border-line bg-surface hover:border-warning"
            }`}
          aria-label={
            item.checked
              ? `Tirar ${item.name} do carrinho`
              : !onPriority
                ? `Marcar ${item.name} como comprado`
                : item.priority
                  ? `Tirar a prioridade de ${item.name}`
                  : `Marcar ${item.name} como prioritário`
          }
          aria-pressed={item.checked || Boolean(onPriority && item.priority)}
        >
          {item.checked ? (
            <motion.span initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }}>
              <Check className="h-4 w-4 text-on-accent" strokeWidth={3} />
            </motion.span>
          ) : (
            item.priority && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
                <Star className="h-4 w-4 fill-white text-white" strokeWidth={2.4} />
              </motion.span>
            )
          )}
        </motion.button>

        <button type="button" onClick={() => onOpen(item)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="min-w-0 flex-1">
            <span className="relative inline-flex max-w-full items-center gap-1.5">
              <span className={`block truncate font-strong transition-colors ${item.checked ? "text-fg-3" : "text-fg"}`}>
                {item.name}
              </span>
              {brandStore && (
                <span title={t("Marca branca {store}", { store: brandStore.name })} aria-label={t("marca branca {store}", { store: brandStore.name })} className="inline-flex shrink-0">
                  <StoreBadge store={brandStore} size={18} />
                </span>
              )}
              <motion.span
                className="absolute top-1/2 left-0 h-[2px] rounded-full bg-fg-3"
                initial={false}
                animate={{ width: item.checked ? "100%" : "0%" }}
                transition={{ duration: 0.28, ease: "easeOut" }}
              />
            </span>
            {noPreference && (
              <span className="flex items-center gap-1 text-xs font-strong text-fg-2">
                <ShoppingBasket className="h-3.5 w-3.5 shrink-0 text-warning" aria-hidden />
                <span className="truncate">{origin ? `Sem preferência · lista '${origin}'` : "Sem preferência"}</span>
              </span>
            )}
            <span className="flex items-center gap-1.5 text-xs font-meta text-fg-3">
              {item.priority && !item.checked && <span className="font-strong text-warning">Prioritário</span>}
              {item.priority && !item.checked && (showStore && store ? true : showQty) && <span>·</span>}
              {showStore && store && (
                <>
                  <StoreBadge store={store} size={14} />
                  <span className="truncate">{store.name}</span>
                </>
              )}
              {showStore && store && showQty && <span>·</span>}
              {showQty && (
                <span>
                  {formatQuantity(qty)} {item.unit || "un"}
                  {pack && ` · ${pack}`}
                </span>
              )}
              {item.addedByName && !showStore && !showQty && !item.priority && <span>por {item.addedByName}</span>}
            </span>
          </span>

          <PriceTag item={item} qty={qty} />
        </button>
      </motion.div>
    </motion.li>
  );
}

function PriceTag({ item, qty }) {
  if (item.unitPrice != null) {
    // Preço por kg/L quando se vende à unidade com embalagem conhecida (ex.: 500 g → 1,58 €/kg).
    const perBase = item.packSize != null ? pricePerBase(item) : null;
    return (
      <span className="shrink-0 text-right">
        <span className={`block heading tabular-nums ${item.checked ? "text-fg-2" : ""}`}>
          {formatEuro(item.lineTotal ?? qty * item.unitPrice)}
        </span>
        {perBase ? (
          <span className="block text-[11px] text-fg-3 tabular-nums">{formatPerBase(perBase)}</span>
        ) : (
          qty !== 1 && (
            <span className="block text-[11px] text-fg-3 tabular-nums">
              {formatEuro(item.unitPrice)}/{item.unit || "un"}
            </span>
          )
        )}
      </span>
    );
  }
  if (item.estimatedUnitPrice != null) {
    return (
      <span
        className="shrink-0 text-right"
        title={item.estimateTypical ? "Preço médio nos supermercados" : "Estimativa com base no último preço pago"}
      >
        <span className="block font-meta text-fg-2 tabular-nums">~{formatEuro(qty * item.estimatedUnitPrice)}</span>
        <span className="block text-[11px] text-fg-3">
          {item.estimateTypical ? "preço médio" : item.estimateFromOtherStore ? "outro mercado" : "última vez"}
        </span>
      </span>
    );
  }
  return (
    <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-highlight px-2.5 py-1 text-xs font-strong text-fg-2">
      <Plus className="h-3 w-3" strokeWidth={3} /> preço
    </span>
  );
}
