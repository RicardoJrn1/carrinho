"use client";

import { motion } from "framer-motion";
import { Check, ReceiptText, RotateCcw, ShieldCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import StoreBadge from "@/components/stores/StoreBadge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { usePriceSettings, useStores } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { plural } from "@/lib/format";
import { t } from "@/lib/i18n";
import { parsePack, parseReceipt } from "@/lib/receipt";
import { formatPack } from "@/lib/unitPrice";
import { normalizeName } from "@/lib/text";

/**
 * Importar preços de uma nota de compras (só administradores):
 *  1. escolher o mercado e colar o texto da nota;
 *  2. rever os produtos lidos (nome — de preferência o do catálogo —, preço, kg/un, embalagem, marca própria);
 *  3. gravar como preços estimados desse mercado (POST /api/admin/prices).
 * Ver lib/receipt.js para como cada linha é lida.
 */
export default function ImportPricesPage() {
  const { data: settings } = usePriceSettings();
  const { data: stores = [] } = useStores();
  const toast = useToast();
  const [storeId, setStoreId] = useState(null);
  const [text, setText] = useState("");
  const [rows, setRows] = useState(null); // null = ainda a colar a nota
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);

  const appStores = stores.filter((s) => !s.custom);
  const store = appStores.find((s) => s.id === storeId);
  const header = <PageHeader backHref="/app/admin" subtitle="Administração" title="Importar preços" />;

  const checked = useMemo(() => (rows ?? []).filter((r) => r.include), [rows]);
  const repeated = useMemo(() => {
    const count = new Map();
    for (const r of checked) count.set(normalizeName(r.name), (count.get(normalizeName(r.name)) ?? 0) + 1);
    return new Set([...count].filter(([, n]) => n > 1).map(([key]) => key));
  }, [checked]);
  const invalid = checked.filter((r) => !normalizeName(r.name) || !(priceOf(r.price) > 0) || parsePack(r.pack) === undefined);

  if (!settings) {
    return (
      <>
        {header}
        <PageLoader />
      </>
    );
  }
  if (!settings.manager) {
    return (
      <>
        {header}
        <EmptyState
          emoji="🔒"
          icon={ShieldCheck}
          title="Só para administradores"
          text={t("Esta página é só para os administradores da app.")}
        />
      </>
    );
  }

  const read = () => {
    const parsed = parseReceipt(text, store?.name ?? "").map((r) => ({
      ...r,
      price: String(r.unitPrice.toFixed(2)).replace(".", ","),
      pack: r.packSize ? formatPack(r.packSize, r.packUnit) : "",
    }));
    if (parsed.length === 0) {
      toast(t("Não encontrei produtos com preço. Cada linha deve acabar no preço, ex.: Arroz 1,29"), "error");
      return;
    }
    setRows(parsed);
  };

  const update = (id, patch) => setRows((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const save = async () => {
    setSaving(true);
    try {
      const items = checked.map((r) => {
        const { packSize, packUnit } = parsePack(r.pack);
        return {
          name: r.name.trim(),
          unitPrice: priceOf(r.price),
          unit: r.unit,
          packSize: r.unit === "kg" ? null : packSize,
          packUnit: r.unit === "kg" ? null : packUnit,
          storeBrand: r.storeBrand,
        };
      });
      const result = await api("/api/admin/prices", { method: "POST", body: { storeId, items } });
      setDone(result);
      toast(t("Preços gravados"));
    } catch (error) {
      toast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const restart = () => {
    setRows(null);
    setText("");
    setDone(null);
  };

  if (done) {
    return (
      <>
        {header}
        <EmptyState
          emoji="✅"
          icon={Check}
          title={t("Preços gravados")}
          text={`${store?.name}: ${plural(done.created, "produto novo", "produtos novos")} e ${plural(done.updated, "atualizado", "atualizados")} nos preços estimados.`}
        />
        <div className="flex flex-col gap-3">
          <Link href="/app/precos" className="w-full">
            <Button className="w-full">Ver preços</Button>
          </Link>
          <Button variant="soft" onClick={restart}>
            Importar outra nota
          </Button>
        </div>
      </>
    );
  }

  if (rows == null) {
    return (
      <>
        {header}
        <p className="mb-3 px-1 text-sm font-meta text-fg-2">
          {t(
            "Cole as linhas de uma nota de compras: cada produto com o preço no fim. Os preços ficam como preços estimados do mercado, para todos.",
          )}
        </p>

        <p className="mb-2 px-1 text-sm font-strong text-fg-2">Mercado</p>
        <div role="radiogroup" aria-label="Mercado" className="-mx-1 mb-4 flex flex-wrap gap-2 px-1">
          {appStores.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={storeId === s.id}
              onClick={() => setStoreId(s.id)}
              className={`flex h-10 items-center gap-1.5 rounded-full pr-3.5 pl-1.5 text-sm font-strong transition-colors
                ${storeId === s.id ? "bg-primary text-on-primary" : "border border-line bg-surface text-fg-2 hover:bg-soft"}`}
            >
              <StoreBadge store={s} size={26} />
              {s.name}
            </button>
          ))}
        </div>

        <label htmlFor="nota" className="mb-1.5 block px-1 text-sm font-strong text-fg-2">
          Nota de compras
        </label>
        <textarea
          id="nota"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          placeholder={"Arroz Basmati PD (2 un.)\t3,78\nCoxa de frango (0,638 kg)\t3,82\nSalsa 50g\t0,99"}
          className="mb-4 w-full rounded-control border border-line bg-surface p-4 font-meta text-sm text-fg outline-none
            placeholder:text-fg-3 focus:border-focus cartoon:border-2"
        />
        <Button className="w-full" disabled={!storeId || !text.trim()} onClick={read}>
          <ReceiptText className="h-5 w-5" />
          Ler nota
        </Button>
      </>
    );
  }

  return (
    <>
      {header}
      <div className="mb-4 flex items-center gap-3 rounded-card bg-surface p-4 shadow-soft ring-1 ring-line/60">
        <StoreBadge store={store} size={36} />
        <div className="min-w-0 flex-1">
          <p className="heading text-base">{store?.name}</p>
          <p className="text-sm font-meta text-fg-2">
            {plural(rows.length, "produto lido", "produtos lidos")} · {rows.filter((r) => r.inCatalog).length}{" "}
            com o nome do catálogo
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setRows(null)}>
          Voltar
        </Button>
      </div>
      <p className="mb-3 px-1 text-xs text-fg-3">
        {t(
          "Use os nomes que se escrevem nas listas (os do catálogo), para as estimativas aparecerem. Produtos ao peso ficam em €/kg.",
        )}
      </p>

      <ul className="mb-4 flex flex-col gap-3">
        {rows.map((r) => (
          <ReviewRow
            key={r.id}
            row={r}
            repeated={r.include && repeated.has(normalizeName(r.name))}
            onChange={(patch) => update(r.id, patch)}
          />
        ))}
      </ul>

      {invalid.length > 0 && (
        <p className="mb-3 px-1 text-sm font-meta text-danger">
          {t("Corrija os produtos marcados (nome, preço ou embalagem) antes de gravar.")}
        </p>
      )}
      <Button
        className="mb-2 w-full"
        loading={saving}
        disabled={checked.length === 0 || invalid.length > 0}
        onClick={save}
      >
        {t("Gravar {count} nos preços estimados", { count: plural(checked.length, "preço", "preços") })}
      </Button>
    </>
  );
}

function ReviewRow({ row, repeated, onChange }) {
  const priceOk = priceOf(row.price) > 0;
  const packOk = row.unit === "kg" || parsePack(row.pack) !== undefined;
  const nameOk = normalizeName(row.name) !== "";
  const showReceiptName = normalizeName(row.name) !== normalizeName(row.receiptName);

  return (
    <motion.li
      layout
      className={`rounded-card bg-surface p-3 shadow-soft ring-1 ring-line/60 ${row.include ? "" : "opacity-55"}`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          role="checkbox"
          aria-checked={row.include}
          aria-label={row.include ? "Não importar" : "Importar"}
          onClick={() => onChange({ include: !row.include })}
          className={`mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors
            ${row.include ? "border-primary bg-primary text-on-primary" : "border-line bg-surface"}`}
        >
          {row.include && <Check className="h-4 w-4" strokeWidth={3} />}
        </button>
        <div className="min-w-0 flex-1">
          <input
            aria-label="Nome do produto"
            value={row.name}
            onChange={(e) => onChange({ name: e.target.value })}
            className={`h-11 w-full rounded-control border bg-surface px-3 font-strong text-fg outline-none focus:border-focus
              ${nameOk ? "border-line" : "border-danger"}`}
          />
          <p className="mt-1 truncate text-xs text-fg-3" title={row.original}>
            {t("Na nota:")} {row.receiptName}
            {showReceiptName && (
              <button
                type="button"
                onClick={() => onChange({ name: row.receiptName })}
                className="ml-1.5 inline-flex items-center gap-0.5 font-strong text-fg-2 underline"
              >
                <RotateCcw className="h-3 w-3" /> usar este
              </button>
            )}
          </p>
          {repeated && (
            <p className="mt-1 flex items-center gap-1 text-xs font-meta text-warning">
              <TriangleAlert className="h-3.5 w-3.5" />
              {t("Nome repetido: fica só o último. Mude o nome ou desmarque um.")}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <div
              className={`flex h-10 items-center rounded-control border bg-surface pl-3 ${priceOk ? "border-line" : "border-danger"}`}
            >
              <span className="text-sm font-strong text-fg-3">€</span>
              <input
                aria-label="Preço"
                inputMode="decimal"
                value={row.price}
                onChange={(e) => onChange({ price: e.target.value })}
                className="h-full w-16 bg-transparent px-2 font-meta text-fg tabular-nums outline-none"
              />
            </div>
            <div role="radiogroup" aria-label="Vendido" className="flex h-10 rounded-control bg-subtle p-1">
              {[
                ["un", "/un"],
                ["kg", "/kg"],
              ].map(([unit, label]) => (
                <button
                  key={unit}
                  type="button"
                  role="radio"
                  aria-checked={row.unit === unit}
                  onClick={() => onChange({ unit })}
                  className={`rounded-control px-2.5 text-sm font-strong
                    ${row.unit === unit ? "bg-surface text-fg shadow-soft" : "text-fg-3"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {row.unit === "un" && (
              <input
                aria-label="Embalagem"
                placeholder="Embalagem"
                value={row.pack}
                onChange={(e) => onChange({ pack: e.target.value })}
                className={`h-10 w-24 rounded-control border bg-surface px-2.5 text-sm font-meta text-fg outline-none
                  placeholder:text-fg-3 focus:border-focus ${packOk ? "border-line" : "border-danger"}`}
              />
            )}
            <button
              type="button"
              aria-pressed={row.storeBrand}
              onClick={() => onChange({ storeBrand: !row.storeBrand })}
              className={`h-10 rounded-control px-2.5 text-xs font-strong transition-colors
                ${row.storeBrand ? "bg-primary text-on-primary" : "border border-line bg-surface text-fg-3"}`}
            >
              Marca própria
            </button>
          </div>
        </div>
      </div>
    </motion.li>
  );
}

/** "1,89" → 1.89 (NaN se não for um número). */
function priceOf(text) {
  const value = String(text ?? "")
    .trim()
    .replace(/\s|€/g, "")
    .replace(",", ".");
  return /^\d+(\.\d{1,2})?$/.test(value) ? Number(value) : NaN;
}
