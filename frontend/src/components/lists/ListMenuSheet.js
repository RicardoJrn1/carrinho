"use client";

import { Bookmark, Copy, LayoutList, PanelBottomOpen, Pencil, Share2, Trash2 } from "lucide-react";
import { useState } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import { t } from "@/lib/i18n";

/**
 * Opções da lista: partilhar, agrupar por secção, editar, guardar como lista base, eliminar (com confirmação).
 * bySection / onToggleSection: arrumar os itens por secção da loja (preferência deste dispositivo).
 * openOnAdd / onToggleOpenOnAdd: abrir os detalhes do item logo ao adicioná-lo (idem).
 */
export default function ListMenuSheet({
  open,
  onClose,
  onShare,
  onCopy,
  bySection,
  onToggleSection,
  openOnAdd,
  onToggleOpenOnAdd,
  onRename,
  onSaveTemplate,
  onDelete,
}) {
  const [confirming, setConfirming] = useState(false);

  const close = () => {
    setConfirming(false);
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={close} title="Opções da lista">
      <div className="space-y-2">
        <div className="flex gap-2">
          <Button variant="soft" className="flex-1 justify-start" onClick={onShare}>
            <Share2 className="h-5 w-5" /> {t("Partilhar (WhatsApp…)")}
          </Button>
          <Button variant="soft" size="icon" className="h-12 w-12" onClick={onCopy} aria-label="Copiar a lista como texto" title="Copiar texto">
            <Copy className="h-5 w-5" />
          </Button>
        </div>

        <Switch icon={LayoutList} label={t("Agrupar por secção da loja")} checked={bySection} onChange={onToggleSection} />
        <Switch
          icon={PanelBottomOpen}
          label="Abrir detalhes ao adicionar"
          checked={openOnAdd}
          onChange={onToggleOpenOnAdd}
        />

        <Button variant="soft" className="w-full justify-start" onClick={onRename}>
          <Pencil className="h-5 w-5" /> Editar lista (nome, ícone, grupo, preços)
        </Button>
        <Button variant="soft" className="w-full justify-start" onClick={onSaveTemplate}>
          <Bookmark className="h-5 w-5" /> {t("Guardar como lista base")}
        </Button>
        {confirming ? (
          <div className="rounded-control bg-danger-soft p-4">
            <p className="mb-3 font-meta">{t("Eliminar a lista e todos os itens? O histórico de compras mantém-se.")}</p>
            <div className="flex gap-2">
              <Button variant="soft" className="flex-1" onClick={() => setConfirming(false)}>
                Cancelar
              </Button>
              <Button variant="destructive" className="flex-1" onClick={onDelete}>
                {t("Eliminar")}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="danger" className="w-full justify-start" onClick={() => setConfirming(true)}>
            <Trash2 className="h-5 w-5" /> {t("Eliminar lista")}
          </Button>
        )}
      </div>
    </BottomSheet>
  );
}

function Switch({ icon: Icon, label, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="flex h-12 w-full items-center gap-2 rounded-control bg-subtle px-5 text-[15px] font-strong text-fg transition-colors hover:bg-line"
    >
      <Icon className="h-5 w-5" />
      <span className="flex-1 text-left">{label}</span>
      <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${checked ? "bg-accent-fill" : "bg-line"}`}>
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow-soft transition-all ${checked ? "left-[18px]" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}
