"use client";

import { Bookmark, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useSWRConfig } from "swr";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { SAVED_LISTS_KEY, useSavedLists } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { formatShortDate, plural } from "@/lib/format";

/** Grupos (listas base com nome) por casa. Igual ao limite do servidor. */
export const MAX_GROUPS = 5;
const NEW = "novo";

/**
 * Grupos: listas base guardadas, com nome (ex.: «Semana», «Mês», «Churrasco»), até 5 por casa.
 * Ao criar uma lista, pode começar-se com os itens de um grupo.
 *  - list (opcional): guarda esta lista num grupo (substitui os itens dele) ou num grupo novo;
 *  - sem list: só para ver, renomear e apagar os grupos.
 */
export default function GroupsSheet({ open, onClose, list }) {
  const { data: groups = [] } = useSavedLists();
  const { mutate } = useSWRConfig();
  const toast = useToast();
  const saving = Boolean(list);
  const canCreate = groups.length < MAX_GROUPS;

  const [choice, setChoice] = useState(NEW); // id do grupo onde guardar, ou NEW
  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState(null); // { id, name }
  const [deleting, setDeleting] = useState(null); // id
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRenaming(null);
    setDeleting(null);
    setNewName(list?.name ?? "");
    // Por omissão: o grupo onde esta lista (ou outra do mesmo mercado) foi guardada por último; senão, um novo.
    const same = [...groups]
      .filter((g) => (g.storeId ?? null) === (list?.storeId ?? null))
      .sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)))[0];
    setChoice(same ? same.id : canCreate ? NEW : (groups[0]?.id ?? NEW));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = () => mutate(SAVED_LISTS_KEY);

  const rename = async () => {
    const name = renaming.name.trim();
    if (!name) return;
    try {
      await api(`/api/saved-lists/${renaming.id}`, { method: "PATCH", body: { name } });
      setRenaming(null);
      refresh();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const remove = async (group) => {
    try {
      await api(`/api/saved-lists/${group.id}`, { method: "DELETE" });
      setDeleting(null);
      if (choice === group.id) setChoice(NEW);
      refresh();
      toast(`Grupo «${group.name}» apagado`);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const save = async () => {
    const body = choice === NEW ? { name: newName.trim() } : { savedListId: choice };
    if (choice === NEW && !body.name) return;
    setBusy(true);
    try {
      const saved = await api(`/api/lists/${list.id}/save`, { method: "POST", body });
      refresh();
      toast(`${choice === NEW ? "Grupo criado" : "Grupo atualizado"}: «${saved.name}» · ${plural(saved.itemCount, "item", "itens")}`);
      onClose();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const chosen = groups.find((g) => g.id === choice);

  return (
    <BottomSheet open={open} onClose={onClose} title={saving ? "Guardar num grupo" : "Grupos"}>
      <p className="-mt-1 mb-4 text-sm text-fg-2">
        {saving
          ? `Os itens desta lista ficam guardados no grupo (substituem os que lá estavam). Ao criar uma lista, pode começar com eles. Até ${MAX_GROUPS} grupos.`
          : `Listas base com nome, até ${MAX_GROUPS}. Para guardar uma lista num grupo, abra-a e escolha «Guardar num grupo» nas opções.`}
      </p>

      <ul className="space-y-2" role={saving ? "radiogroup" : undefined} aria-label={saving ? "Grupo" : undefined}>
        {groups.map((g) => {
          const selected = saving && choice === g.id;
          if (renaming?.id === g.id) {
            return (
              <li key={g.id} className="flex items-center gap-2 rounded-control border border-focus bg-surface p-2">
                <input
                  value={renaming.name}
                  onChange={(e) => setRenaming({ ...renaming, name: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      rename();
                    }
                  }}
                  maxLength={40}
                  autoFocus
                  aria-label="Novo nome do grupo"
                  className="h-10 min-w-0 flex-1 rounded-control bg-soft px-3 font-meta outline-none"
                />
                <Button size="icon" className="h-10 w-10" onClick={rename} aria-label="Guardar nome">
                  <Check className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-10 w-10" onClick={() => setRenaming(null)} aria-label="Cancelar">
                  <X className="h-4 w-4" />
                </Button>
              </li>
            );
          }
          if (deleting === g.id) {
            return (
              <li key={g.id} className="rounded-control bg-danger-soft p-3">
                <p className="mb-2 text-sm font-meta">Apagar o grupo «{g.name}»? As listas que já criou não mudam.</p>
                <div className="flex gap-2">
                  <Button variant="soft" className="flex-1" onClick={() => setDeleting(null)}>
                    Cancelar
                  </Button>
                  <Button variant="destructive" className="flex-1" onClick={() => remove(g)}>
                    Apagar
                  </Button>
                </div>
              </li>
            );
          }
          return (
            <li
              key={g.id}
              className={`flex items-center gap-2 rounded-control border p-2 pl-3 transition-colors ${
                selected ? "border-focus bg-selected" : "border-line bg-surface"
              }`}
            >
              <button
                type="button"
                role={saving ? "radio" : undefined}
                aria-checked={saving ? selected : undefined}
                onClick={saving ? () => setChoice(g.id) : undefined}
                className={`flex min-w-0 flex-1 items-center gap-2.5 text-left ${saving ? "" : "cursor-default"}`}
              >
                <Bookmark className={`h-4 w-4 shrink-0 ${selected ? "fill-current" : ""}`} />
                <span className="min-w-0">
                  <span className="block truncate font-strong">{g.name}</span>
                  <span className="block truncate text-xs text-fg-3">
                    {plural(g.itemCount, "item", "itens")} · {formatShortDate(g.savedAt)}
                    {g.itemCount > 0 && ` · ${g.items.slice(0, 3).map((i) => i.name).join(", ")}`}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setRenaming({ id: g.id, name: g.name })}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-fg-2 hover:bg-soft"
                aria-label={`Mudar o nome de ${g.name}`}
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleting(g.id)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-danger hover:bg-danger-soft"
                aria-label={`Apagar ${g.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          );
        })}

        {saving && canCreate && (
          <li
            className={`rounded-control border p-2 pl-3 transition-colors ${
              choice === NEW ? "border-focus bg-selected" : "border-dashed border-line bg-surface"
            }`}
          >
            <button
              type="button"
              role="radio"
              aria-checked={choice === NEW}
              onClick={() => setChoice(NEW)}
              className="flex w-full items-center gap-2.5 py-1.5 text-left font-strong"
            >
              <Plus className="h-4 w-4 shrink-0" /> Novo grupo
            </button>
            {choice === NEW && (
              <Input
                label="Nome do grupo"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={40}
                placeholder="Ex.: Compras do mês"
                className="mt-1 mb-1"
              />
            )}
          </li>
        )}
      </ul>

      {!saving && groups.length === 0 && <p className="text-sm text-fg-3">Ainda não há grupos.</p>}
      {saving && !canCreate && (
        <p className="mt-2 text-xs text-fg-3">Já tem {MAX_GROUPS} grupos: guarde por cima de um, ou apague um para criar outro.</p>
      )}

      {saving && (
        <Button
          className="mt-5 w-full"
          size="lg"
          loading={busy}
          disabled={choice === NEW ? !newName.trim() || !canCreate : !chosen}
          onClick={save}
        >
          {choice === NEW ? `Criar grupo${newName.trim() ? ` «${newName.trim()}»` : ""}` : `Guardar em «${chosen?.name ?? ""}»`}
        </Button>
      )}
    </BottomSheet>
  );
}
