"use client";

import { motion } from "framer-motion";
import { ChartPie, ListChecks, Tags, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useFamily } from "@/hooks/useApi";

const TABS = [
  { href: "/app", label: "Listas", icon: ListChecks, match: (p) => p === "/app" || p.startsWith("/app/lista") },
  { href: "/app/historico", label: "Gastos", icon: ChartPie, match: (p) => p.startsWith("/app/historico") },
  { href: "/app/precos", label: "Preços", icon: Tags, match: (p) => p.startsWith("/app/precos") },
  { href: "/app/familia", label: "Família", icon: Users, match: (p) => p.startsWith("/app/familia") },
];

export default function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { data: family } = useFamily();
  // Pedidos para entrar na família, à espera do responsável.
  const pendingCount =
    family && family.ownerId === user?.id ? family.members.filter((m) => m.pending).length : 0;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 pb-safe" aria-label="Navegação principal">
      <div className="mx-auto max-w-lg px-4">
        <ul className="flex items-center justify-around rounded-card bg-surface/95 p-1.5 shadow-lift ring-1 ring-line backdrop-blur">
          {TABS.map(({ href, label, icon: Icon, match }) => {
            const active = match(pathname);
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  className={`relative flex flex-col items-center gap-0.5 rounded-card py-2 text-xs font-strong transition-colors
                    ${active ? "text-fg" : "text-fg-3 hover:text-fg-2"}`}
                  aria-current={active ? "page" : undefined}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-card bg-selected"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">
                    <Icon className="h-5 w-5" strokeWidth={2.4} />
                    {href === "/app/familia" && pendingCount > 0 && (
                      <span
                        className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] leading-none font-strong text-white tabular-nums"
                        aria-label={`${pendingCount} pedidos para entrar`}
                      >
                        {pendingCount}
                      </span>
                    )}
                  </span>
                  <span className="relative">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
