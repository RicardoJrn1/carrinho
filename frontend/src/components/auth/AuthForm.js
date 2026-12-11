"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Home, KeyRound, ShoppingCart, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import LanguagePicker from "@/components/settings/LanguagePicker";
import BrandMark from "@/components/ui/BrandMark";
import { msg, t } from "@/lib/i18n";
import FamilyCodeForm from "./FamilyCodeForm";
import PasswordForm from "./PasswordForm";

const METHODS = [
  { key: "senha", label: msg("Utilizador e senha"), icon: UserRound },
  { key: "codigo", label: "Código da família", icon: KeyRound },
];

/**
 * Ecrã de "Entrar" e "Criar conta". mode: "login" | "register"
 * No login há duas formas de entrar: utilizador + senha, ou código da família + nome.
 * Um link /entrar?codigo=K7MP2Q abre já no modo "Código da família" com o código preenchido.
 */
export default function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const { status } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeRedirect(params.get("voltar"));
  const inviteCode = params.get("codigo") || "";
  const removed = params.get("removido") === "1";
  const [method, setMethod] = useState(inviteCode ? "codigo" : "senha");
  const byCode = !isRegister && method === "codigo";

  useEffect(() => {
    if (status === "authenticated") router.replace(next);
  }, [status, next, router]);

  // Acorda o servidor (alojamento grátis) enquanto a pessoa escreve o login.
  useEffect(() => {
    fetch("/api/health").catch(() => {});
  }, []);

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-10">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-7 text-center">
        <BrandMark icon={byCode ? Home : ShoppingCart} emoji={byCode ? "🏡" : "🛒"} />
        <h1 className="mt-3 heading text-3xl">
          {isRegister ? "Criar conta" : byCode ? "Entrar na família" : "Olá de novo!"}
        </h1>
        <p className="mt-1 text-fg-2">
          {isRegister
            ? "Comece a organizar as compras da família."
            : byCode
              ? "Use o código que recebeu e o seu nome."
              : t("Entre para ver as vossas listas.")}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="rounded-sheet bg-surface p-6 shadow-lift ring-1 ring-line/60"
      >
        {removed && (
          <p className="mb-4 rounded-control bg-highlight p-3 text-sm text-fg-2">
            {t("Foi removido(a) da família por quem a gere. Para voltar, peça um novo convite.")}
          </p>
        )}
        {!isRegister && (
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-control bg-soft p-1" role="tablist" aria-label="Forma de entrar">
            {METHODS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={method === key}
                onClick={() => setMethod(key)}
                className={`relative flex h-11 items-center justify-center gap-1.5 rounded-control px-1 text-[13px] font-strong transition-colors
                  ${method === key ? "text-fg" : "text-fg-3 hover:text-fg-2"}`}
              >
                {method === key && (
                  <motion.span
                    layoutId="auth-method"
                    className="absolute inset-0 rounded-control bg-surface shadow-soft"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <Icon className="relative h-4 w-4 shrink-0" />
                <span className="relative leading-tight">{t(label)}</span>
              </button>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={byCode ? "codigo" : "senha"}
            initial={{ opacity: 0, x: byCode ? 16 : -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: byCode ? -16 : 16 }}
            transition={{ duration: 0.18 }}
          >
            {byCode ? <FamilyCodeForm initialCode={inviteCode} /> : <PasswordForm isRegister={isRegister} />}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <p className="mt-6 text-center font-meta text-fg-2">
        {isRegister ? "Já tem conta? " : byCode ? "Quer criar a sua própria família? " : "Ainda não tem conta? "}
        <Link
          href={`${isRegister ? "/entrar" : "/criar-conta"}${params.get("voltar") ? `?voltar=${encodeURIComponent(next)}` : ""}`}
          className="font-strong text-link underline-offset-4 hover:underline moderno:underline"
        >
          {isRegister ? "Entrar" : "Criar conta"}
        </Link>
      </p>

      <div className="mt-4">
        <LanguagePicker compact />
      </div>
    </div>
  );
}

/** Só permite voltar para páginas internas da app (evita redirecionamentos externos). */
function safeRedirect(path) {
  return path && path.startsWith("/app") ? path : "/app";
}
