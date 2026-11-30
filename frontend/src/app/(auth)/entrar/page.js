import { Suspense } from "react";
import AuthForm from "@/components/auth/AuthForm";

export const metadata = {
  title: "Entrar",
  description: "Entre na sua conta Carrinho para ver as listas de compras da família.",
  alternates: { canonical: "/entrar" },
};

export default function LoginPage() {
  return (
    <Suspense>
      <AuthForm mode="login" />
    </Suspense>
  );
}
