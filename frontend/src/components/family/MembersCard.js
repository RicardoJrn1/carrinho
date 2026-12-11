"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, UserMinus, X } from "lucide-react";
import { useState } from "react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { t } from "@/lib/i18n";

/**
 * Membros da família.
 * O responsável vê os pedidos para entrar (aprovar / recusar) e pode remover membros.
 * onChanged(familia) recebe a família atualizada devolvida pelo servidor.
 */
export default function MembersCard({ family, me, onChanged }) {
  const toast = useToast();
  const [confirmId, setConfirmId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const isOwner = family.ownerId === me?.id;
  const pending = family.members.filter((m) => m.pending);
  const active = family.members.filter((m) => !m.pending);

  const act = async (member, action) => {
    setBusyId(member.id);
    try {
      const updated =
        action === "approve"
          ? await api(`/api/families/members/${member.id}/approve`, { method: "POST" })
          : await api(`/api/families/members/${member.id}`, { method: "DELETE" });
      onChanged(updated);
      toast(
        action === "approve"
          ? `${member.name} entrou na família`
          : member.pending
            ? `Pedido de ${member.name} recusado`
            : `${member.name} saiu da família`,
      );
    } catch (e) {
      toast(e.message, "error");
    }
    setBusyId(null);
    setConfirmId(null);
  };

  return (
    <>
      {isOwner && pending.length > 0 && (
        <Card className="mb-4 ring-2 ring-focus/25">
          <div className="mb-1 flex items-center gap-2">
            <h2 className="heading text-lg">Pedidos para entrar</h2>
            <span className="rounded-full bg-primary px-2 text-xs font-strong text-on-primary tabular-nums">
              {pending.length}
            </span>
          </div>
          <p className="mb-3 text-sm text-fg-3">{t("Aprove só quem conhece. Até lá, não vêem as listas.")}</p>
          <ul className="space-y-3">
            <AnimatePresence initial={false}>
              {pending.map((m) => (
                <motion.li
                  key={m.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="rounded-control border border-line p-3"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={m.name} color={m.avatarColor} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-strong">{m.name}</p>
                      <p className="text-xs text-fg-3">{m.familyLogin ? "Entrou com o código" : "Tem conta no Carrinho"}</p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="danger"
                      aria-label={`Recusar ${m.name}`}
                      disabled={busyId === m.id}
                      onClick={() => act(m, "remove")}
                    >
                      <X className="h-4 w-4" /> Recusar
                    </Button>
                    <Button size="sm" loading={busyId === m.id} onClick={() => act(m, "approve")}>
                      <Check className="h-4 w-4" /> Aprovar
                    </Button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </Card>
      )}

      <Card className="mb-4">
        <h2 className="mb-3 heading text-lg">Membros</h2>
        <ul className="space-y-2">
          {active.map((m) => {
            const isMe = m.id === me?.id;
            const canRemove = isOwner && !isMe && !m.owner;
            return (
              <li key={m.id}>
                <div className="flex items-center gap-3">
                  <Avatar name={m.name} color={m.avatarColor} size={40} />
                  <span className="min-w-0 truncate font-strong">{m.name}</span>
                  {m.owner && (
                    <span className="rounded-full bg-subtle px-2 py-0.5 text-xs font-strong text-fg-2">Responsável</span>
                  )}
                  {isMe && <span className="rounded-full bg-subtle px-2 py-0.5 text-xs font-strong text-fg-2">você</span>}
                  {canRemove && confirmId !== m.id && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="ml-auto h-9 w-9"
                      aria-label={`Remover ${m.name}`}
                      onClick={() => setConfirmId(m.id)}
                    >
                      <UserMinus className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <AnimatePresence>
                  {confirmId === m.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-2 rounded-control bg-danger-soft p-3">
                        <p className="mb-2.5 text-sm font-meta">
                          {t("Remover {name} da família? Deixa de ver as listas e o histórico.", { name: m.name })}
                        </p>
                        <div className="flex gap-2">
                          <Button size="sm" variant="soft" className="flex-1" onClick={() => setConfirmId(null)}>
                            Cancelar
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="flex-1"
                            loading={busyId === m.id}
                            onClick={() => act(m, "remove")}
                          >
                            Remover
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
