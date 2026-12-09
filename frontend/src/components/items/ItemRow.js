"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatEuro, formatQuantity } from "@/lib/format";
import { formatPack, formatPerBase, pricePerBase } from "@/lib/unitPrice";
import StoreBadge from "@/components/stores/StoreBadge";

/** Tempo a segurar o dedo num item para aparecer a lixeira. */
const LONG_PRESS_MS = 450;
/** Se o dedo se mexer mais do que isto, é um deslizar (scroll), não um "segurar". */
const MOVE_TOLERANCE_PX = 10;

/**
 * Linha de um item da lista.
 *  - tocar no círculo risca/desrisca;
 *  - tocar no resto abre os detalhes (preço, mercado, quantidade);
 *  - segurar o item mostra a lixeira; tocar nela apaga (tocar fora cancela).
 * brandStore: item de marca branca → o logótipo desse mercado aparece ao lado do nome.
 * noPreference: item "sem preferência" (de qualquer mercado) mostrado numa lista de mercado — fica
 *   destacado; origin = de que lista vem (se for de outra).
 */
export default function ItemRow({ item, store, showStore, brandStore, noPreference, origin, highlighted, onToggle, onOpen, onDelete }) {
  const qty = Number(item.quantity) || 1;
  const pack = formatPack(item.packSize, item.packUnit);
  const showQty = qty !== 1 || item.unit || pack;

  const [deleting, setDeleting] = useState(false);
  const rowRef = useRef(null);
  const timer = useRef(null);
  const startPoint = useRef(null);
  const longPressed = useRef(false); // o "segurar" não pode terminar num toque normal

  const cancelPress = () => {
    clearTimeout(timer.current);
    startPoint.current = null;
  };
  const pressStart = (e) => {
    if (!onDelete || (e.pointerType === "mouse" && e.button !== 0)) return;
    longPressed.current = false;
    startPoint.current = { x: e.clientX, y: e.clientY };
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      longPressed.current = true;
      setDeleting(true);
      navigator.vibrate?.(15);
    }, LONG_PRESS_MS);
  };
  const pressMove = (e) => {
    const p = startPoint.current;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > MOVE_TOLERANCE_PX) cancelPress();
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // Com a lixeira à mostra: tocar fora do item (ou esperar uns segundos) volta ao normal.
  useEffect(() => {
    if (!deleting) return;
    const onDown = (e) => {
      if (!rowRef.current?.contains(e.target)) setDeleting(false);
    };
    document.addEventListener("pointerdown", onDown);
    const t = setTimeout(() => setDeleting(false), 5000);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      clearTimeout(t);
    };
  }, [deleting]);

  return (
    <motion.li
      ref={rowRef}
      data-item-id={noPreference ? undefined : item.id}
      layout
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      // Esbatido enquanto não chega ao servidor (ex.: adicionado sem rede); pode-se usar na mesma.
      animate={{ opacity: item.pending ? 0.6 : 1, y: 0, scale: deleting ? 0.985 : 1 }}
      exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      onPointerDown={pressStart}
      onPointerMove={pressMove}
      onPointerUp={cancelPress}
      onPointerLeave={cancelPress}
      onPointerCancel={cancelPress}
      onContextMenu={(e) => e.preventDefault()}
      onClickCapture={(e) => {
        // O toque que terminou o "segurar" não risca nem abre o item.
        if (longPressed.current) {
          longPressed.current = false;
          e.stopPropagation();
          e.preventDefault();
        }
      }}
      className={`flex select-none items-center gap-3 rounded-control px-3 py-2.5 transition-colors [-webkit-touch-callout:none]
        ${
          deleting
            ? "bg-danger-soft ring-1 ring-danger/40"
            : highlighted
              ? "bg-highlight shadow-soft ring-2 ring-focus" // vindo da pesquisa: «é este»
              : noPreference
              ? "border-2 border-dashed border-warning/60 bg-warning-soft/60"
              : item.checked
                ? "bg-subtle/60"
                : "bg-surface shadow-soft ring-1 ring-line/70"
        }`}
    >
      <motion.button
        type="button"
        whileTap={{ scale: 0.8 }}
        onClick={() => onToggle(item)}
        className={`flex h-7 w-7 cartoon:h-8 cartoon:w-8 shrink-0 items-center justify-center rounded-full border-2 cartoon:border-[2.5px] transition-colors
          ${item.checked ? "border-accent bg-accent-fill" : "border-line bg-surface hover:border-accent"}`}
        aria-label={
          item.checked
            ? `Desmarcar ${item.name}`
            : noPreference
              ? `Comprar ${item.name} aqui`
              : `Marcar ${item.name} como comprado`
        }
        aria-pressed={item.checked}
      >
        {item.checked && (
          <motion.span initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }}>
            <Check className="h-4 w-4 text-on-accent" strokeWidth={3} />
          </motion.span>
        )}
      </motion.button>

      <button
        type="button"
        onClick={() => (deleting ? setDeleting(false) : onOpen(item))}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="relative inline-flex max-w-full items-center gap-1.5">
            <span className={`block truncate font-strong transition-colors ${item.checked ? "text-fg-3" : "text-fg"}`}>
              {item.name}
            </span>
            {brandStore && (
              <span title={`Marca branca ${brandStore.name}`} aria-label={`marca branca ${brandStore.name}`} className="inline-flex shrink-0">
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
              <span className="truncate">Sem preferência{origin ? ` · lista «${origin}»` : ""}</span>
            </span>
          )}
          <span className="flex items-center gap-1.5 text-xs font-meta text-fg-3">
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
            {item.addedByName && !showStore && !showQty && <span>por {item.addedByName}</span>}
          </span>
        </span>

        {!deleting && <PriceTag item={item} qty={qty} />}
      </button>

      <AnimatePresence>
        {deleting && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            onClick={() => {
              setDeleting(false);
              onDelete(item);
            }}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-control bg-danger px-3 text-sm font-strong text-white"
            aria-label={`Apagar ${item.name}`}
          >
            <Trash2 className="h-4 w-4" />
            Apagar
          </motion.button>
        )}
      </AnimatePresence>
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
      <span className="shrink-0 text-right" title="Estimativa com base no último preço pago">
        <span className="block font-meta text-fg-2 tabular-nums">~{formatEuro(qty * item.estimatedUnitPrice)}</span>
        <span className="block text-[11px] text-fg-3">{item.estimateFromOtherStore ? "outro mercado" : "última vez"}</span>
      </span>
    );
  }
  return (
    <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-highlight px-2.5 py-1 text-xs font-strong text-fg-2">
      <Plus className="h-3 w-3" strokeWidth={3} /> preço
    </span>
  );
}
