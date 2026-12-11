"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { t } from "@/lib/i18n";
import FormError from "./FormError";
import WakingHint from "./WakingHint";

/** Utilizador + senha. isRegister = true para "Criar conta". */
export default function PasswordForm({ isRegister }) {
  const { login, register } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isRegister) await register(form.username.trim(), form.password);
      else await login(form.username.trim(), form.password);
      // Sucesso: o AuthForm redireciona assim que a sessão fica ativa.
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input
        label={t("Utilizador")}
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={form.username}
        onChange={(e) => setForm((f) => ({ ...f, username: e.target.value.replace(/\s/g, "") }))}
        required
        minLength={isRegister ? 3 : undefined}
        maxLength={30}
        pattern={isRegister ? "[A-Za-z0-9._\\-]{3,30}" : undefined}
        title={isRegister ? "3 a 30 letras, números, ponto, hífen ou underscore" : undefined}
        hint={isRegister ? "Ex.: ana, joao.silva — sem espaços" : undefined}
      />
      <Input
        label="Senha"
        type="password"
        autoComplete={isRegister ? "new-password" : "current-password"}
        value={form.password}
        onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
        required
        minLength={isRegister ? 6 : undefined}
        hint={isRegister ? "Mínimo 6 caracteres" : undefined}
      />
      <FormError message={error} />
      <Button type="submit" size="lg" className="w-full" loading={busy}>
        {isRegister ? "Criar conta" : "Entrar"}
      </Button>
      <WakingHint active={busy} />
    </form>
  );
}
