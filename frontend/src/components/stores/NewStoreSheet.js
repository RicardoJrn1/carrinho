"use client";

import { useState } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { STORE_COLORS } from "@/lib/stores";
import StoreBadge from "./StoreBadge";

/** Criar um mercado próprio da família (ex.: "Talho do Sr. Manuel"). */
export default function NewStoreSheet({ open, onClose, onCreate }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(STORE_COLORS[3]);
  const [emoji, setEmoji] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    const ok = await onCreate({ name: name.trim(), color, emoji: emoji.trim() || null });
    setBusy(false);
    if (ok) {
      setName("");
      setEmoji("");
      onClose();
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Novo mercado">
      <form onSubmit={submit} className="space-y-5">
        <div className="flex items-center gap-3">
          <StoreBadge store={{ name: name || "?", color, emoji: emoji.trim() || null }} size={56} />
          <Input className="flex-1" label="Nome" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Ex.: Mercearia da esquina" />
        </div>
        <Input label="Emoji (opcional)" value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={4} placeholder="🥩" />
        <div>
          <p className="mb-1.5 text-sm font-strong text-fg-2">Cor</p>
          <div className="flex flex-wrap gap-2">
            {STORE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-10 w-10 rounded-full transition-transform ${color === c ? "scale-110 ring-4 ring-fg/20" : ""}`}
                style={{ background: c }}
                aria-label={`Cor ${c}`}
                aria-pressed={color === c}
              />
            ))}
          </div>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!name.trim()}>
          Criar mercado
        </Button>
      </form>
    </BottomSheet>
  );
}
