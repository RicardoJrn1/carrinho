"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import PendingApproval from "@/components/family/PendingApproval";
import { PageLoader } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { t } from "@/lib/i18n";

export const ONBOARDING_PATH = "/app/boas-vindas";

/**
 * Protege a área /app:
 *  - sem sessão                       → /entrar
 *  - sem família                      → /app/boas-vindas (criar ou entrar numa família)
 *  - a aguardar aprovação             → ecrã "À espera de aprovação"
 *  - removido (conta só com código)   → termina a sessão e mostra aviso no login
 */
export default function AuthGuard({ children }) {
  const { status, user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const authenticated = status === "authenticated";
  const needsLogin = status === "anonymous" || status === "signedOut" || status === "removed";
  // Quem entrou só com o código e foi removido não tem outra família para onde ir.
  const removedCodeMember = authenticated && user?.familyLogin && !user?.familyId;
  const needsFamily = authenticated && !user?.familyId && !removedCodeMember && pathname !== ONBOARDING_PATH;
  const pending = authenticated && user?.familyId && user?.pending;

  useEffect(() => {
    if (removedCodeMember) logout("removed");
    else if (needsLogin) {
      const target =
        status === "removed"
          ? "/entrar?removido=1"
          : status === "signedOut"
            ? "/entrar"
            : `/entrar?voltar=${encodeURIComponent(pathname)}`;
      router.replace(target);
    } else if (needsFamily) router.replace(ONBOARDING_PATH);
  }, [removedCodeMember, needsLogin, needsFamily, status, pathname, router, logout]);

  if (status === "waking") return <PageLoader label={t("A acordar o servidor… pode demorar até um minuto.")} />;
  if (status === "loading" || needsLogin || needsFamily || removedCodeMember) return <PageLoader />;
  if (pending) return <PendingApproval />;
  return children;
}
