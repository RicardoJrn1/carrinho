"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { t } from "@/lib/i18n";
import FormError from "./FormError";
import WakingHint from "./WakingHint";

/**
 * Entrar só com o código da família + nome.
 * Na primeira vez cria o membro; depois, o mesmo nome volta a entrar na mesma conta.
 */
export default function FamilyCodeForm({ initialCode = "" }) {
  const { loginWithFamilyCode } = useAuth();
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await loginWithFamilyCode(code.trim(), name.trim());
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        label="Código da família"
        placeholder="Ex.: K7MP2Q"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={12}
        required
        className="[&_input]:tracking-[0.2em] [&_input]:heading"
      />
      <Input
        label={t("O seu nome")}
        placeholder="Ex.: Ana"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoComplete="given-name"
        maxLength={40}
        required
        hint="Se já entrou antes, use o mesmo nome."
      />
      <FormError message={error} />
      <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!code.trim() || !name.trim()}>
        Entrar na família
      </Button>
      <WakingHint active={busy} />
    </form>
  );
}
