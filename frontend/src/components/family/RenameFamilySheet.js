"use client";

import { useEffect, useState } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { t } from "@/lib/i18n";

/** Mudar o nome da casa (só o responsável). onSave(nome) devolve false se falhar. */
export default function RenameFamilySheet({ open, currentName, onClose, onSave }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setName(currentName || "");
  }, [open, currentName]);

  const trimmed = name.trim();
  const unchanged = trimmed === (currentName || "").trim();

  const submit = async (e) => {
    e.preventDefault();
    if (!trimmed || unchanged) return;
    setBusy(true);
    const ok = await onSave(trimmed);
    setBusy(false);
    if (ok !== false) onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Nome da casa">
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          autoFocus
          hint="Todos os membros passam a ver o novo nome."
        />
        <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!trimmed || unchanged}>
          {t("Guardar")}
        </Button>
      </form>
    </BottomSheet>
  );
}
