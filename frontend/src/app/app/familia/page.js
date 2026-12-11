"use client";

import { motion } from "framer-motion";
import { ChevronRight, FolderOpen, Copy, LogOut, Pencil, Plus, Share2, ShieldCheck, UserMinus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSWRConfig } from "swr";
import PageHeader from "@/components/layout/PageHeader";
import LanguagePicker from "@/components/settings/LanguagePicker";
import ThemePicker from "@/components/settings/ThemePicker";
import MembersCard from "@/components/family/MembersCard";
import RenameFamilySheet from "@/components/family/RenameFamilySheet";
import GroupsSheet from "@/components/lists/GroupsSheet";
import NewStoreSheet from "@/components/stores/NewStoreSheet";
import StoreBadge from "@/components/stores/StoreBadge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { PageLoader } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import { useFamily, useGroups, usePriceSettings, useStores } from "@/hooks/useApi";
import { api } from "@/lib/api";
import { MAX_GROUPS } from "@/lib/groups";
import { t } from "@/lib/i18n";

export default function FamilyPage() {
  const { user, logout, setUser, reloadUser } = useAuth();
  const { data: family, mutate: mutateFamily } = useFamily();
  const { data: stores = [], mutate: mutateStores } = useStores();
  const { mutate } = useSWRConfig();
  const [creatingStore, setCreatingStore] = useState(false);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const { data: groups = [] } = useGroups();
  const { data: priceSettings } = usePriceSettings();
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const router = useRouter();
  const toast = useToast();

  if (!family) return <PageLoader />;

  const isOwner = family.ownerId === user?.id;
  const ownerName = family.members.find((m) => m.owner)?.name ?? t("quem gere a família");

  const clearCache = () => mutate(() => true, undefined, { revalidate: false });

  // O link abre o login já no modo "Código da família", com o código preenchido.
  const inviteLink = () => `${window.location.origin}/entrar?codigo=${family.inviteCode}`;

  const shareCode = async () => {
    const text = t("Entra na nossa lista de compras \"{name}\" no Carrinho: basta o código {code} e o teu nome.", {
      name: family.name,
      code: family.inviteCode,
    });
    try {
      if (navigator.share) await navigator.share({ title: "Carrinho", text, url: inviteLink() });
      else {
        await navigator.clipboard.writeText(`${text} ${inviteLink()}`);
        toast("Convite copiado!");
      }
    } catch {
      /* partilha cancelada */
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(family.inviteCode);
      toast("Código copiado!");
    } catch {
      toast("Não foi possível copiar", "error");
    }
  };

  const createStore = async (body) => {
    try {
      await api("/api/stores", { method: "POST", body });
      await mutateStores();
      toast("Mercado criado!");
      return true;
    } catch (e) {
      toast(e.message, "error");
      return false;
    }
  };

  /** Só o responsável: muda o nome da casa. */
  const renameFamily = async (name) => {
    try {
      const updated = await api("/api/families/me", { method: "PATCH", body: { name } });
      mutateFamily(updated, false);
      reloadUser(); // o nome da casa também aparece noutros ecrãs
      toast("Nome da casa atualizado");
      return true;
    } catch (e) {
      toast(e.message, "error");
      return false;
    }
  };

  const leave = async () => {
    try {
      const me = await api("/api/families/leave", { method: "POST" });
      await clearCache();
      setUser(me);
      router.replace("/app/boas-vindas");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const signOut = async () => {
    await clearCache();
    logout(); // o AuthGuard leva para /entrar
  };

  return (
    <>
      <PageHeader
        subtitle={t("A vossa casa")}
        title={family.name}
        action={
          isOwner && (
            <Button size="icon" variant="soft" aria-label="Renomear casa" onClick={() => setRenaming(true)}>
              <Pencil className="h-4 w-4" />
            </Button>
          )
        }
      />

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="mb-4 bg-linear-to-br from-highlight to-tile/60 text-center">
          <p className="text-sm font-strong text-fg-2">Código de convite</p>
          <button onClick={copyCode} className="mx-auto my-2 flex items-center gap-2 heading text-4xl tracking-[0.25em]">
            {family.inviteCode}
            <Copy className="h-5 w-5 text-fg-3" />
          </button>
          <p className="mb-4 text-sm text-fg-2">
            {isOwner
              ? t("Quem entrar com este código fica à espera da sua aprovação.")
              : t("Quem entrar com este código fica à espera da aprovação de {name}.", { name: ownerName })}
          </p>
          <Button onClick={shareCode} className="w-full">
            <Share2 className="h-5 w-5" /> Convidar
          </Button>
        </Card>
      </motion.div>

      <MembersCard family={family} me={user} onChanged={(updated) => mutateFamily(updated, false)} />

      <Card className="mb-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="heading text-lg">Mercados</h2>
          <Button size="sm" variant="soft" onClick={() => setCreatingStore(true)}>
            <Plus className="h-4 w-4" /> Novo
          </Button>
        </div>
        <ul className="flex flex-wrap gap-2">
          {stores.map((s) => (
            <li key={s.id} className="flex items-center gap-2 rounded-full bg-soft py-1 pr-3 pl-1 text-sm font-strong">
              <StoreBadge store={s} size={26} />
              {s.name}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mb-4">
        <button type="button" onClick={() => setGroupsOpen(true)} className="flex w-full items-center gap-3 text-left">
          <FolderOpen className="h-5 w-5 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block heading text-lg">Grupos</span>
            <span className="block truncate text-sm text-fg-3">
              {groups.length
                ? `${groups.map((g) => g.name).join(", ")} · ${groups.length} de ${MAX_GROUPS}`
                : `Pastas de listas (ex.: Casa, Viagem), até ${MAX_GROUPS}`}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-fg-3" />
        </button>
      </Card>

      {priceSettings?.manager && (
        <Card className="mb-4">
          <Link href="/app/admin" className="flex w-full items-center gap-3 text-left">
            <ShieldCheck className="h-5 w-5 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block heading text-lg">Administração</span>
              <span className="block truncate text-sm text-fg-3">{t("Utilizadores, famílias e compras na app")}</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-fg-3" />
          </Link>
        </Card>
      )}

      <Card className="mb-4">
        <h2 className="mb-1 heading text-lg">Aparência</h2>
        <p className="mb-3 text-sm text-fg-3">{t("O tema fica guardado neste dispositivo.")}</p>
        <ThemePicker />
      </Card>

      <Card className="mb-4">
        <h2 className="mb-1 heading text-lg">Idioma</h2>
        <p className="mb-3 text-sm text-fg-3">{t("O idioma fica guardado neste dispositivo.")}</p>
        <LanguagePicker />
      </Card>

      <div className="space-y-2">
        <Button variant="soft" className="w-full" onClick={signOut}>
          <LogOut className="h-5 w-5" /> {t("Terminar sessão")}
        </Button>
        {user?.familyLogin ? null : confirmLeave ? (
          <div className="rounded-control bg-danger-soft p-4">
            <p className="mb-3 text-sm font-meta">
              {t("Sair da família? Deixa de ver as listas e o histórico partilhados.")}
              {isOwner && " A função de responsável passa para outro membro."}
            </p>
            <div className="flex gap-2">
              <Button variant="soft" className="flex-1" onClick={() => setConfirmLeave(false)}>
                Cancelar
              </Button>
              <Button variant="destructive" className="flex-1" onClick={leave}>
                Sair
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="ghost" className="w-full" onClick={() => setConfirmLeave(true)}>
            <UserMinus className="h-5 w-5" /> Sair da família
          </Button>
        )}
      </div>

      <GroupsSheet open={groupsOpen} onClose={() => setGroupsOpen(false)} />
      <NewStoreSheet open={creatingStore} onClose={() => setCreatingStore(false)} onCreate={createStore} />
      <RenameFamilySheet
        open={renaming}
        currentName={family.name}
        onClose={() => setRenaming(false)}
        onSave={renameFamily}
      />
    </>
  );
}
