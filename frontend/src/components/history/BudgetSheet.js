"use client";

import { useEffect, useState } from "react";
import { useSWRConfig } from "swr";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import MoneyInput, { toCents } from "@/components/ui/MoneyInput";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { formatEuro } from "@/lib/format";
import { t } from "@/lib/i18n";

/** Definir (ou tirar) o orçamento mensal da casa. É partilhado por toda a família. */
export default function BudgetSheet({ open, onClose, current }) {
  const [cents, setCents] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const { mutate } = useSWRConfig();

  useEffect(() => {
    if (open) setCents(toCents(current));
  }, [open, current]);

  const save = async (value) => {
    setBusy(true);
    try {
      await api("/api/families/me/budget", { method: "PUT", body: { monthlyBudget: value } });
      await Promise.all([mutate("/api/stats"), mutate("/api/families/me")]);
      toast(value ? `Orçamento: ${formatEuro(value)} por mês` : t("Orçamento retirado"));
      onClose();
    } catch (e) {
      toast(e.message, "error");
    }
    setBusy(false);
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Orçamento mensal">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (cents) save(cents / 100);
        }}
        className="space-y-4"
      >
        <p className="text-sm text-fg-2">
          {t(
            "Quanto querem gastar por mês em compras? A app avisa quando chegarem aos 80% e ao finalizar uma compra que passe o limite. Vale para toda a família.",
          )}
        </p>
        <MoneyInput label="Por mês" value={cents} onChange={setCents} hint={t("Escreva só os números: 40000 = 400,00 €")} />
        <Button type="submit" className="w-full" loading={busy} disabled={!cents}>
          {t("Guardar")}
        </Button>
        {current != null && (
          <Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={() => save(null)}>
            {t("Tirar orçamento")}
          </Button>
        )}
      </form>
    </BottomSheet>
  );
}
