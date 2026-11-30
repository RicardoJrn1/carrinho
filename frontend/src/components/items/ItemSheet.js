"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import StoreBadge from "@/components/stores/StoreBadge";
import StorePicker from "@/components/stores/StorePicker";
import MoneyInput, { toCents } from "@/components/ui/MoneyInput";
import { formatEuro, formatQuantity, roundCents } from "@/lib/format";

const UNITS = ["un", "kg", "g", "L", "emb"];

/**
 * Detalhes de um item: a "calculadora" (quantidade × preço) e a troca de mercado.
 * lockedStore: numa lista "de um mercado", o mercado é fixo e não se pode trocar.
 */
export default function ItemSheet({ item: openItem, stores, lockedStore, onClose, onSave, onDelete }) {
  // Mantém o último item aberto para o conteúdo não desaparecer durante a animação de fecho.
  const [item, setItem] = useState(null);
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (openItem) {
      const item = openItem;
      setItem(item);
      setForm({
        name: item.name,
        quantity: Number(item.quantity) || 1,
        unit: item.unit || "un",
        priceCents: toCents(item.unitPrice), // preço em cêntimos (inteiro) ou null
        storeId: item.storeId ?? null,
      });
    }
  }, [openItem]);

  const open = Boolean(openItem);
  const price = form?.priceCents != null ? form.priceCents / 100 : null;
  const total = price != null ? roundCents(price * form.quantity) : null;
  const step = form && (form.unit === "kg" || form.unit === "L") ? 0.5 : form?.unit === "g" ? 100 : 1;

  const set = (changes) => setForm((f) => ({ ...f, ...changes }));

  const save = () => {
    if (!form.name.trim()) return;
    const changes = {};
    if (form.name.trim() !== item.name) changes.name = form.name.trim();
    if (form.quantity !== Number(item.quantity)) changes.quantity = form.quantity;
    if (form.unit !== (item.unit || "un")) changes.unit = form.unit;
    if (price !== (item.unitPrice != null ? Number(item.unitPrice) : null)) changes.unitPrice = price;
    if (form.storeId !== (item.storeId ?? null)) changes.storeId = form.storeId;
    if (Object.keys(changes).length) onSave(item, changes);
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Detalhes do item">
      {item && form && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className="space-y-5"
        >
          <Input label="Produto" value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={120} />

          {/* Quantidade */}
          <section>
            <p className="mb-1.5 text-sm font-strong text-fg-2">Quantidade</p>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="soft"
                size="icon"
                onClick={() => set({ quantity: Math.max(step, roundQty(form.quantity - step)) })}
                aria-label="Diminuir"
              >
                <Minus className="h-5 w-5" />
              </Button>
              <motion.span
                key={form.quantity}
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="min-w-16 text-center heading text-2xl tabular-nums"
              >
                {formatQuantity(form.quantity)}
              </motion.span>
              <Button
                type="button"
                variant="soft"
                size="icon"
                onClick={() => set({ quantity: roundQty(form.quantity + step) })}
                aria-label="Aumentar"
              >
                <Plus className="h-5 w-5" />
              </Button>
              <div className="ml-auto flex flex-wrap justify-end gap-1">
                {UNITS.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => set({ unit: u, quantity: u === "g" ? 500 : form.unit === "g" ? 1 : form.quantity })}
                    className={`rounded-full px-2.5 py-1 text-xs font-strong transition-colors
                      ${form.unit === u ? "bg-selected text-fg" : "bg-subtle text-fg-2"}`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Calculadora de preço */}
          <section className="rounded-card bg-highlight p-4">
            <div className="flex items-end gap-3">
              <MoneyInput
                className="flex-1"
                label={`Preço por ${form.unit}`}
                value={form.priceCents}
                onChange={(priceCents) => set({ priceCents })}
                hint="Escreva só os números: 129 = 1,29 €"
              />
              {item.estimatedUnitPrice != null && item.unitPrice == null && (
                <button
                  type="button"
                  onClick={() => set({ priceCents: toCents(item.estimatedUnitPrice) })}
                  className="mb-1 rounded-control bg-surface px-3 py-2 text-xs font-strong text-fg-2 shadow-soft"
                >
                  Último
                  <span className="block heading text-sm text-fg">{formatEuro(item.estimatedUnitPrice)}</span>
                </button>
              )}
            </div>
            <AnimatePresence>
              {total != null && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 flex items-baseline justify-between text-sm font-meta text-fg-2"
                >
                  <span>
                    {formatQuantity(form.quantity)} {form.unit} × {formatEuro(price)}
                  </span>
                  <span className="heading text-xl text-fg">{formatEuro(total)}</span>
                </motion.p>
              )}
            </AnimatePresence>
          </section>

          {/* Mercado */}
          <section>
            <p className="mb-1.5 text-sm font-strong text-fg-2">Comprar em</p>
            {lockedStore ? (
              <div className="flex items-center gap-3 rounded-control bg-soft p-3">
                <StoreBadge store={lockedStore} size={36} />
                <div className="min-w-0">
                  <p className="truncate font-strong">{lockedStore.name}</p>
                  <p className="text-xs font-meta text-fg-3">Esta lista é só deste mercado</p>
                </div>
              </div>
            ) : (
              <StorePicker stores={stores} value={form.storeId} onChange={(storeId) => set({ storeId })} />
            )}
          </section>

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="danger"
              size="icon"
              className="h-12 w-12"
              aria-label="Remover item"
              onClick={() => {
                onDelete(item);
                onClose();
              }}
            >
              <Trash2 className="h-5 w-5" />
            </Button>
            <Button type="submit" className="flex-1" disabled={!form.name.trim()}>
              Guardar
            </Button>
          </div>
        </form>
      )}
    </BottomSheet>
  );
}

function roundQty(n) {
  return Math.round(n * 1000) / 1000;
}
