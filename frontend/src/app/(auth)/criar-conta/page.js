import { Suspense } from "react";
import AuthForm from "@/components/auth/AuthForm";

export const metadata = {
  title: "Criar conta",
  description: "Crie uma conta grátis e organize a lista de compras da família por mercado.",
  alternates: { canonical: "/criar-conta" },
};

export default function RegisterPage() {
  return (
    <Suspense>
      <AuthForm mode="register" />
    </Suspense>
  );
}
