"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Home, KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import BrandMark from "@/components/ui/BrandMark";
import Input from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { capitalize } from "@/lib/format";
import { t } from "@/lib/i18n";

/** Primeiro passo depois do registo: criar uma família ou entrar numa com o código. */
export default function WelcomePage() {
  const { user, setUser } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState("create");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user?.familyId) router.replace("/app");
  }, [user, router]);

  useEffect(() => {
    setValue(mode === "create" && user ? `Casa de ${capitalize(user.name)}` : "");
    setError("");
  }, [mode, user]);

  const submit = async (e) => {
    e.preventDefault();
    if (!value.trim()) return;
    setBusy(true);
    setError("");
    try {
      const me =
        mode === "create"
          ? await api("/api/families", { method: "POST", body: { name: value.trim() } })
          : await api("/api/families/join", { method: "POST", body: { inviteCode: value.trim() } });
      setUser(me);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col justify-center py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <BrandMark icon={Home} emoji="🏡" />
        <h1 className="mt-4 heading text-3xl">Bem-vindo(a), {capitalize(user?.name)}!</h1>
        <p className="mx-auto mt-2 max-w-xs text-fg-2">
          {t("As listas são partilhadas pela família. Crie a sua ou entre numa que já existe.")}
        </p>
      </motion.div>

      <div className="mx-auto mt-8 grid w-full max-w-sm grid-cols-2 gap-2 rounded-card bg-surface p-1.5 shadow-soft">
        {[
          { key: "create", label: "Criar", icon: Home },
          { key: "join", label: "Tenho código", icon: KeyRound },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            className={`relative flex h-11 items-center justify-center gap-2 rounded-control text-sm font-strong ${mode === key ? "text-fg" : "text-fg-3"}`}
          >
            {mode === key && <motion.span layoutId="welcome-mode" className="absolute inset-0 rounded-control bg-tile" />}
            <Icon className="relative h-4 w-4" />
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.form
          key={mode}
          initial={{ opacity: 0, x: mode === "create" ? -20 : 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0 }}
          onSubmit={submit}
          className="mx-auto mt-5 w-full max-w-sm space-y-4"
        >
          {mode === "create" ? (
            <Input label="Nome da família" value={value} onChange={(e) => setValue(e.target.value)} maxLength={80} error={error} />
          ) : (
            <Input
              label="Código de convite"
              placeholder="Ex.: K7MP2Q"
              value={value}
              onChange={(e) => setValue(e.target.value.toUpperCase())}
              maxLength={12}
              autoCapitalize="characters"
              autoComplete="off"
              error={error}
              hint={t("Peça o código a quem já está na família. Depois, o responsável tem de aprovar a sua entrada.")}
            />
          )}
          <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!value.trim()}>
            {mode === "create" ? "Criar família" : "Entrar na família"}
          </Button>
        </motion.form>
      </AnimatePresence>
    </div>
  );
}
