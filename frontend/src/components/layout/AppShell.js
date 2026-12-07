"use client";

import { usePathname } from "next/navigation";
import { ToastProvider } from "@/components/ui/Toast";
import AuthGuard, { ONBOARDING_PATH } from "./AuthGuard";
import BottomNav from "./BottomNav";
import ConnectionStatus from "./ConnectionStatus";

/** Estrutura comum da área autenticada (/app). */
export default function AppShell({ children }) {
  const pathname = usePathname();
  // A lista tem a sua própria barra inferior (calculadora); o onboarding não tem navegação.
  const showNav = !pathname.startsWith("/app/lista/") && pathname !== ONBOARDING_PATH;

  return (
    <ToastProvider>
      <ConnectionStatus />
      <AuthGuard>
        <main className={`mx-auto min-h-dvh max-w-lg px-4 ${showNav ? "pb-32" : "pb-40"}`}>{children}</main>
        {showNav && <BottomNav />}
      </AuthGuard>
    </ToastProvider>
  );
}
