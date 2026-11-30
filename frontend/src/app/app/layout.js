import AppShell from "@/components/layout/AppShell";

// Área privada: não deve aparecer nos motores de busca.
export const metadata = {
  title: "A minha lista",
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }) {
  return <AppShell>{children}</AppShell>;
}
