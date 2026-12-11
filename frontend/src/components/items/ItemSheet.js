"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Tag, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import ThemedIcon from "@/components/ui/ThemedIcon";
import StoreBadge from "@/components/stores/StoreBadge";
import StorePicker from "@/components/stores/StorePicker";
import MoneyInput, { toCents } from "@/components/ui/MoneyInput";
import { usePrices } from "@/hooks/useApi";
import { formatEuro, formatQuantity, formatShortDate, roundCents } from "@/lib/format";
import { t } from "@/lib/i18n";
import { findStore } from "@/lib/stores";
import { normalizeName } from "@/lib/text";
import { formatPack, formatPerBase, PACK_UNITS, pricePerBase } from "@/lib/unitPrice";
import { SECTIONS, sectionOf } from "@/lib/catalog";

const UNITS = ["un", "kg", "g", "L", "emb"];

/**
 * Detalhes de um item: a "calculadora" (quantidade × preço) e a troca de mercado.
 * Abre também logo depois de adicionar um item (item.isNew), para ver o preço e a quantidade.
 * lockedStore: numa lista "de um mercado", o mercado é fixo e não se pode trocar.
 * priceSource: de onde vêm os preços da lista — "estimated" (preços estimados) ou "mixed" (os da casa).
 * priceNote: explicação curta sobre o preço (ex.: o preço que anotar fica só nesta lista).
 */
export default function ItemSheet({
  item: openItem,
  stores,
  lockedStore,
  priceSource = "mixed",
  priceNote,
  onClose,
  onSave,
  onDelete,
}) {
  // Mantém o último item aberto para o conteúdo não desaparecer durante a animação de fecho.
  const [item, setItem] = useState(null);
  const [form, setForm] = useState(null);
  // Aviso "noutro mercado foi mais barato": { changes, mode, current, cheaper: [{ store, price, ref }] }
  const [priceWarning, setPriceWarning] = useState(null);
  // Últimos preços deste produto em cada mercado (para comparar ao guardar).
  const { data: products } = usePrices(openItem ? openItem.name : null, priceSource);

  useEffect(() => {
    if (openItem) {
      const item = openItem;
      setItem(item);
      setPriceWarning(null);
      setForm({
        name: item.name,
        quantity: Number(item.quantity) || 1,
        unit: item.unit || "un",
        priceCents: toCents(item.unitPrice), // preço em cêntimos (inteiro) ou null
        storeId: item.storeId ?? null,
        // Tamanho da embalagem (texto, para aceitar "1,5") e a sua unidade
        packSize: item.packSize != null ? String(Number(item.packSize)).replace(".", ",") : "",
        packUnit: item.packUnit || "g",
        category: item.category ?? null, // null = automática (pelo nome)
        storeBrand: Boolean(item.storeBrand),
      });
    }
  }, [openItem]);

  const open = Boolean(openItem);
  const price = form?.priceCents != null ? form.priceCents / 100 : null;
  const total = price != null ? roundCents(price * form.quantity) : null;
  const step = form && (form.unit === "kg" || form.unit === "L") ? 0.5 : form?.unit === "g" ? 100 : 1;
  // A embalagem só faz sentido para o que se vende à unidade / embalagem (não ao kg).
  const usesPack = form && (form.unit === "un" || form.unit === "emb");
  const pack = usesPack ? parsePack(form.packSize, form.packUnit) : null;
  const perBase = form ? pricePerBase({ unitPrice: price, unit: form.unit, ...pack }) : null;

  const set = (changes) => setForm((f) => ({ ...f, ...changes }));

  const save = () => {
    if (!form.name.trim()) return;
    const changes = {};
    if (form.name.trim() !== item.name) changes.name = form.name.trim();
    if (form.quantity !== Number(item.quantity)) changes.quantity = form.quantity;
    if (form.unit !== (item.unit || "un")) changes.unit = form.unit;
    if (price !== (item.unitPrice != null ? Number(item.unitPrice) : null)) changes.unitPrice = price;
    if (form.storeId !== (item.storeId ?? null)) changes.storeId = form.storeId;
    if (form.category !== (item.category ?? null)) changes.category = form.category;
    if (form.storeBrand !== Boolean(item.storeBrand)) changes.storeBrand = form.storeBrand;
    const oldPack = item.packSize != null ? { packSize: Number(item.packSize), packUnit: item.packUnit } : null;
    if (!samePack(pack, oldPack)) {
      Object.assign(changes, pack ?? { packSize: null, packUnit: null });
    }

    // Preço novo (ou embalagem nova) mais caro do que da última vez noutro mercado → avisa antes de guardar.
    if (price != null && form.storeId != null && ("unitPrice" in changes || "packSize" in changes)) {
      const current = { price, unit: form.unit, pack, perBase };
      const warning = cheaperElsewhere(products, item.name, form.storeId, current, stores);
      if (warning) {
        setPriceWarning({ changes, current, ...warning });
        return;
      }
    }
    finish(changes);
  };

  const finish = (changes) => {
    if (Object.keys(changes).length) onSave(item, changes);
    onClose();
  };

  if (priceWarning) {
    const { mode, current, cheaper } = priceWarning;
    const best = cheaper[0];
    const here = findStore(stores, form.storeId);
    const byBase = mode === "base";
    const now = byBase ? current.perBase.value : current.price;
    const diff = now - best.ref;
    const pct = Math.round((diff / now) * 100);
    const per = byBase ? `/${current.perBase.unit}` : form.unit !== "un" ? `/${form.unit}` : "";
    const bestPack = formatPack(best.price.packSize, best.price.packUnit);
    return (
      <BottomSheet open={open} onClose={onClose} title="Há mais barato">
        <div className="space-y-4">
          <div className="flex gap-3 rounded-card bg-highlight p-4">
            <ThemedIcon emoji="🏷️" icon={Tag} emojiClassName="text-2xl" iconClassName="mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-fg-2">
              {best.price.estimated ? (
                <>
                  No <strong className="font-strong text-fg">{best.store.name}</strong>, o preço estimado de{" "}
                  <strong className="font-strong text-fg">{item.name}</strong> é{" "}
                </>
              ) : (
                <>
                  {t("Da última vez no {store} comprou {item} a", {
                    store: <strong className="font-strong text-fg">{best.store.name}</strong>,
                    item: <strong className="font-strong text-fg">{item.name}</strong>,
                  })}{" "}
                </>
              )}
              <strong className="font-strong text-accent">
                {formatEuro(best.price.unitPrice)}
                {!byBase && per}
              </strong>
              {byBase && bestPack && <> ({bestPack})</>}
              {best.price.recordedAt && <>, {t("a {date}", { date: formatShortDate(best.price.recordedAt) })}</>}.{" "}
              {byBase ? (
                <>
                  Por {current.perBase.unit}: {formatEuro(best.ref)} lá, {formatEuro(now)} no {here.name} —{" "}
                  <strong className="font-strong text-fg">
                    {formatEuro(diff)}/{current.perBase.unit} mais caro
                  </strong>{" "}
                  ({pct}%).
                </>
              ) : (
                <>
                  No {here.name} fica <strong className="font-strong text-fg">{formatEuro(diff)} mais caro</strong> ({pct}%).
                </>
              )}
            </p>
          </div>

          <ul className="divide-y divide-line overflow-hidden rounded-control border border-line">
            <PriceRow
              store={here}
              price={current.price}
              per={byBase ? "" : per}
              pack={formatPack(current.pack?.packSize, current.pack?.packUnit)}
              base={byBase ? current.perBase : null}
              note="agora"
            />
            {cheaper.map((c) => (
              <PriceRow
                key={c.store.id}
                store={c.store}
                price={c.price.unitPrice}
                per={byBase ? "" : per}
                pack={formatPack(c.price.packSize, c.price.packUnit)}
                base={byBase ? { value: c.ref, unit: current.perBase.unit } : null}
                note={`${c.price.estimated ? "estimado" : "última vez"}${c.price.recordedAt ? ` · ${formatShortDate(c.price.recordedAt)}` : ""}`}
                best={c === best}
              />
            ))}
          </ul>

          <div className="space-y-2 pt-1">
            <Button className="w-full" onClick={() => finish(priceWarning.changes)}>
              {t("Guardar mesmo assim")}
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => setPriceWarning(null)}>
              Voltar
            </Button>
          </div>
        </div>
      </BottomSheet>
    );
  }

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
                hint={t("Escreva só os números: 129 = 1,29 €")}
              />
              {item.estimatedUnitPrice != null && item.unitPrice == null && (
                <button
                  type="button"
                  onClick={() => set({ priceCents: toCents(item.estimatedUnitPrice) })}
                  className="mb-1 rounded-control bg-surface px-3 py-2 text-xs font-strong text-fg-2 shadow-soft"
                >
                  {item.estimateTypical ? "Médio" : priceSource === "estimated" ? "Estimado" : "Último"}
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
            {priceNote && <p className="mt-2 text-xs text-fg-3">{priceNote}</p>}

            {usesPack && (
              <div className="mt-4 border-t border-line pt-3">
                <p className="mb-1.5 text-sm font-strong text-fg-2">
                  Tamanho da embalagem <span className="font-normal text-fg-3">(opcional)</span>
                </p>
                <div className="flex items-center gap-2">
                  <input
                    value={form.packSize}
                    onChange={(e) => set({ packSize: e.target.value.replace(/[^\d.,]/g, "") })}
                    inputMode="decimal"
                    placeholder="ex.: 500"
                    aria-label="Tamanho da embalagem"
                    className="h-10 w-24 rounded-control border border-line bg-surface px-3 text-base font-meta tabular-nums outline-none focus:border-focus"
                  />
                  <div className="flex gap-1" role="radiogroup" aria-label="Unidade da embalagem">
                    {PACK_UNITS.map((u) => (
                      <button
                        key={u}
                        type="button"
                        role="radio"
                        aria-checked={form.packUnit === u}
                        onClick={() => set({ packUnit: u })}
                        className={`rounded-full px-2.5 py-1 text-xs font-strong transition-colors
                          ${form.packUnit === u ? "bg-selected text-fg" : "bg-subtle text-fg-2"}`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {perBase && form.unit !== "kg" && form.unit !== "L" && (
              <p className="mt-2 flex items-baseline justify-between text-sm font-meta text-fg-2">
                <span>Preço por {perBase.unit}</span>
                <span className="font-strong text-fg tabular-nums">{formatPerBase(perBase)}</span>
              </p>
            )}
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
            <StoreBrandSwitch
              store={lockedStore ?? (form.storeId != null ? findStore(stores, form.storeId) : null)}
              checked={form.storeBrand}
              onChange={(storeBrand) => set({ storeBrand })}
            />
          </section>

          <CategoryPicker name={form.name} value={form.category} onChange={(category) => set({ category })} />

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
              {item.isNew ? "Concluir" : t("Guardar")}
            </Button>
          </div>
        </form>
      )}
    </BottomSheet>
  );
}

/** Marca branca (marca do próprio mercado): o logótipo do mercado aparece ao lado do nome do item. */
function StoreBrandSwitch({ store, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={!store}
      onClick={() => onChange(!checked)}
      className="mt-2 flex w-full items-center gap-3 rounded-control border border-line bg-surface p-3 text-left transition-colors hover:bg-soft disabled:opacity-50"
    >
      {store ? <StoreBadge store={store} size={28} /> : <span className="h-7 w-7 shrink-0 rounded-full bg-subtle" />}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-strong">{t("Marca branca")}</span>
        <span className="block text-xs text-fg-3">
          {store ? t("Marca do {store} — o logótipo aparece ao lado do nome", { store: store.name }) : "Escolha primeiro o mercado"}
        </span>
      </span>
      <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${checked ? "bg-accent-fill" : "bg-line"}`}>
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow-soft transition-all ${checked ? "left-[18px]" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}

/**
 * Secção da loja do item. Sem escolha, é automática (pelo nome — ex.: "biscoitos" → Doces e snacks).
 * Escolher uma secção fica lembrado para este produto em toda a família.
 */
function CategoryPicker({ name, value, onChange }) {
  const auto = sectionOf(name);
  const current = value ? sectionOf(name, value) : auto;
  return (
    <section>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <p className="text-sm font-strong text-fg-2">
          {t("Secção da loja")}{" "}
          <span className="font-normal text-fg-3">{value ? "(escolhida)" : "(automática)"}</span>
        </p>
        {value && (
          <button type="button" onClick={() => onChange(null)} className="text-xs font-strong text-link underline">
            Automática: {t(auto.name)}
          </button>
        )}
      </div>
      <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="radiogroup" aria-label={t("Secção da loja")}>
        {SECTIONS.map((s) => {
          const selected = s.id === current.id;
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(s.id === auto.id && !value ? null : s.id)}
              className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-strong whitespace-nowrap transition-colors
                ${selected ? "bg-primary text-on-primary" : "border border-line bg-surface text-fg-2"}`}
            >
              <ThemedIcon emoji={s.emoji} icon={s.icon} iconClassName="h-3.5 w-3.5" />
              {t(s.name)}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function PriceRow({ store, price, per, pack, base, note, best }) {
  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <StoreBadge store={store} size={30} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-strong">{store.name}</p>
        <p className="truncate text-xs text-fg-3">{[note, pack].filter(Boolean).join(" · ")}</p>
      </div>
      {best && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-strong text-accent">Mais barato</span>}
      <span className="text-right">
        <span className="block font-strong tabular-nums">
          {formatEuro(price)}
          {per}
        </span>
        {base && <span className="block text-[11px] text-fg-3 tabular-nums">{formatPerBase(base)}</span>}
      </span>
    </li>
  );
}

/** "500" + "g" → { packSize: 500, packUnit: "g" }; vazio ou inválido → null. */
function parsePack(text, unit) {
  const size = Number(String(text ?? "").replace(",", "."));
  return text && size > 0 ? { packSize: size, packUnit: unit } : null;
}

function samePack(a, b) {
  if (!a || !b) return !a && !b;
  return a.packSize === b.packSize && a.packUnit === b.packUnit;
}

/**
 * Mercados onde, da última vez, este produto ficou mais barato do que agora.
 *  - Se der para comparar por kg/L (vendido a peso, ou com tamanho de embalagem dos dois lados),
 *    compara por aí — serve para embalagens de tamanhos diferentes (mode "base").
 *  - Senão, compara o preço da unidade, só com a mesma unidade e a mesma embalagem (mode "unit").
 * Devolve { mode, cheaper: [{ store, price, ref }] } (do mais barato para o mais caro) ou null.
 */
function cheaperElsewhere(products, name, storeId, current, stores) {
  const product = products?.find((p) => p.key === normalizeName(name));
  if (!product) return null;
  const others = product.prices.filter((p) => p.storeId != null && p.storeId !== storeId);
  const sameUnit = (u) => (u || "un") === (current.unit || "un");
  const packOf = (p) => (p.packSize != null ? { packSize: Number(p.packSize), packUnit: p.packUnit } : null);

  const byBase = current.perBase
    ? others
        .filter((p) => p.pricePerBase != null && p.baseUnit === current.perBase.unit)
        .map((p) => ({ price: p, ref: Number(p.pricePerBase) }))
        .filter((c) => c.ref < current.perBase.value - 0.004)
    : [];
  const byUnit = others
    .filter((p) => sameUnit(p.unit) && samePack(packOf(p), current.pack))
    .map((p) => ({ price: p, ref: Number(p.unitPrice) }))
    .filter((c) => c.ref < current.price);

  const [mode, list] = byBase.length ? ["base", byBase] : ["unit", byUnit];
  if (!list.length) return null;
  return {
    mode,
    cheaper: list.sort((a, b) => a.ref - b.ref).map((c) => ({ ...c, store: findStore(stores, c.price.storeId) })),
  };
}

function roundQty(n) {
  return Math.round(n * 1000) / 1000;
}
