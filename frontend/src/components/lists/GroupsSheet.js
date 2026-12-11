"use client";

import { Check, FolderOpen, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useSWRConfig } from "swr";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { GROUPS_KEY, SAVED_LISTS_KEY, useGroups, useLists } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { plural } from "@/lib/format";
import { MAX_GROUPS } from "@/lib/groups";
import { t } from "@/lib/i18n";

/**
 * Grupos de listas (ex.: «Casa», «Viagem»), até 5: criar, mudar o nome e apagar.
 * Só se apaga um grupo vazio (as listas mudam-se de grupo em «Editar lista»), e fica sempre pelo menos um.
 * onCreated(group): chamado depois de criar (ex.: abrir o grupo novo).
 */
export default function GroupsSheet({ open, onClose, onCreated }) {
  const { data: groups = [] } = useGroups();
  const { data: lists } = useLists();
  const { mutate } = useSWRConfig();
  const toast = useToast();
  const canCreate = groups.length < MAX_GROUPS;

  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState(null); // { id, name }
  const [deleting, setDeleting] = useState(null); // id
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNewName("");
    setRenaming(null);
    setDeleting(null);
  }, [open]);

  // Contagem ao vivo (as listas atualizam sozinhas); a do servidor só serve enquanto as listas não chegam.
  const listCount = (g) => (lists ? lists.filter((l) => l.groupId === g.id).length : g.listCount);
  const refresh = () => mutate(GROUPS_KEY);

  const create = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setBusy(true);
    try {
      const group = await api("/api/groups", { method: "POST", body: { name } });
      await refresh();
      setNewName("");
      toast(`Grupo '${group.name}' criado`);
      onCreated?.(group);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const rename = async () => {
    const name = renaming.name.trim();
    if (!name) return;
    try {
      await api(`/api/groups/${renaming.id}`, { method: "PATCH", body: { name } });
      setRenaming(null);
      refresh();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const remove = async (group) => {
    try {
      await api(`/api/groups/${group.id}`, { method: "DELETE" });
      setDeleting(null);
      refresh();
      mutate(SAVED_LISTS_KEY); // as listas base do grupo saem com ele
      toast(t("Grupo '{name}' apagado", { name: group.name }));
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Grupos">
      <p className="-mt-1 mb-4 text-sm text-fg-2">
        {t("Cada grupo tem as suas listas, separadas das outras (ex.: 'Casa', 'Viagem'). Até {max} grupos.", {
          max: MAX_GROUPS,
        })}
      </p>

      <ul className="space-y-2">
        {groups.map((g) => {
          const count = listCount(g);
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
                <Button size="icon" className="h-10 w-10" onClick={rename} aria-label={t("Guardar nome")}>
                  <Check className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-10 w-10" onClick={() => setRenaming(null)} aria-label="Cancelar">
                  <X className="h-4 w-4" />
                </Button>
              </li>
            );
          }
          if (deleting === g.id) {
            const blocked = count > 0 || groups.length <= 1;
            return (
              <li key={g.id} className="rounded-control bg-danger-soft p-3">
                <p className="mb-2 text-sm font-meta">
                  {groups.length <= 1
                    ? t("Tem de haver pelo menos um grupo.")
                    : count > 0
                      ? t("'{name}' ainda tem {count}. Mude-as de grupo (em 'Editar lista') ou apague-as primeiro.", {
                          name: g.name,
                          count: plural(count, "lista", "listas"),
                        })
                      : t("Apagar o grupo '{name}'? As compras feitas nele ficam no histórico.", { name: g.name })}
                </p>
                <div className="flex gap-2">
                  <Button variant="soft" className="flex-1" onClick={() => setDeleting(null)}>
                    {blocked ? "OK" : "Cancelar"}
                  </Button>
                  {!blocked && (
                    <Button variant="destructive" className="flex-1" onClick={() => remove(g)}>
                      {t("Apagar")}
                    </Button>
                  )}
                </div>
              </li>
            );
          }
          return (
            <li key={g.id} className="flex items-center gap-2 rounded-control border border-line bg-surface p-2 pl-3">
              <FolderOpen className="h-4 w-4 shrink-0 text-fg-2" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-strong">{g.name}</span>
                <span className="block text-xs text-fg-3">{plural(count, "lista", "listas")}</span>
              </span>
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
                aria-label={t("Apagar {name}", { name: g.name })}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>

      {canCreate ? (
        <form onSubmit={create} className="mt-5 flex items-end gap-2">
          <Input
            label="Novo grupo"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={40}
            placeholder="Ex.: Viagem"
            className="min-w-0 flex-1"
          />
          <Button type="submit" loading={busy} disabled={!newName.trim()} className="mb-0.5">
            <Plus className="h-4 w-4" /> Criar
          </Button>
        </form>
      ) : (
        <p className="mt-4 text-xs text-fg-3">
          {t("Já tem {max} grupos: apague um para criar outro.", { max: MAX_GROUPS })}
        </p>
      )}
    </BottomSheet>
  );
}

