"use client";

import { Clock } from "lucide-react";
import { useEffect, useState } from "react";
import BrandMark from "@/components/ui/BrandMark";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useActivity } from "@/context/ActivityContext";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { capitalize } from "@/lib/format";
import { t } from "@/lib/i18n";

const RECHECK_MS = 5000;

/**
 * Ecrã de quem pediu para entrar na família e aguarda aprovação do responsável.
 * Verifica sozinho de 5 em 5 segundos; quando for aprovado, as listas aparecem.
 */
export default function PendingApproval() {
  const { user, setUser, reloadUser, logout } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const { isIdle } = useActivity();

  useEffect(() => {
    const id = setInterval(() => {
      if (!isIdle()) reloadUser();
    }, RECHECK_MS);
    return () => clearInterval(id);
  }, [reloadUser, isIdle]);

  const owner = user?.familyOwnerName ? capitalize(user.familyOwnerName) : null;

  const cancelRequest = async () => {
    setBusy(true);
    try {
      setUser(await api("/api/families/leave", { method: "POST" }));
    } catch (e) {
      toast(e.message, "error");
    }
    setBusy(false);
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-10 text-center">
      <div>
        <BrandMark icon={Clock} emoji="⏳" />
      </div>
      <h1 className="mt-4 heading text-2xl">{t("À espera de aprovação")}</h1>
      <p className="mt-2 text-fg-2">
        {t("Pediu para entrar na família {family}.", {
          family: <strong className="font-strong text-fg">{`'${user?.familyName}'`}</strong>,
        })}{" "}
        {owner ? `Assim que ${owner} aprovar` : "Assim que o responsável aprovar"}, as listas aparecem aqui.
      </p>
      <p className="mt-1 text-sm text-fg-3">{t("Esta página atualiza sozinha.")}</p>

      <div className="mt-8 space-y-2">
        <Button variant="soft" className="w-full" onClick={reloadUser}>
          Verificar agora
        </Button>
        {!user?.familyLogin && (
          <Button variant="ghost" className="w-full" loading={busy} onClick={cancelRequest}>
            Cancelar pedido
          </Button>
        )}
        <Button variant="ghost" className="w-full" onClick={() => logout()}>
          {t("Terminar sessão")}
        </Button>
      </div>
    </main>
  );
}
