"use client";

import { Bookmark, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";

/**
 * Opções da lista: editar, guardar como lista base, eliminar (com confirmação).
 * saveHint: explica onde a lista base vai ser oferecida (ex.: "nas próximas listas do Pingo Doce").
 * hasSaved: já existe uma lista base para este mercado → o botão passa a "Atualizar lista base".
 */
export default function ListMenuSheet({ open, onClose, onRename, onSaveTemplate, saveHint, hasSaved, onDelete }) {
  const [confirming, setConfirming] = useState(false);

  const close = () => {
    setConfirming(false);
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={close} title="Opções da lista">
      <div className="space-y-2">
        <Button variant="soft" className="w-full justify-start" onClick={onRename}>
          <Pencil className="h-5 w-5" /> Editar nome e ícone
        </Button>
        <div>
          <Button variant="soft" className="w-full justify-start" onClick={onSaveTemplate}>
            {hasSaved ? (
              <>
                <RefreshCw className="h-5 w-5" /> Atualizar lista base
              </>
            ) : (
              <>
                <Bookmark className="h-5 w-5" /> Guardar como lista base
              </>
            )}
          </Button>
          {saveHint && <p className="mt-1 mb-1 px-1 text-xs text-fg-3">{saveHint}</p>}
        </div>
        {confirming ? (
          <div className="rounded-control bg-danger-soft p-4">
            <p className="mb-3 font-meta">Eliminar a lista e todos os itens? O histórico de compras mantém-se.</p>
            <div className="flex gap-2">
              <Button variant="soft" className="flex-1" onClick={() => setConfirming(false)}>
                Cancelar
              </Button>
              <Button variant="destructive" className="flex-1" onClick={onDelete}>
                Eliminar
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="danger" className="w-full justify-start" onClick={() => setConfirming(true)}>
            <Trash2 className="h-5 w-5" /> Eliminar lista
          </Button>
        )}
      </div>
    </BottomSheet>
  );
}
