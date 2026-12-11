import { ShoppingCart } from "lucide-react";
import { t } from "@/lib/i18n";
import ThemedIcon from "./ThemedIcon";

export default function Spinner({ className = "h-6 w-6" }) {
  return (
    <span
      role="status"
      aria-label={t("A carregar")}
      className={`inline-block animate-spin rounded-full border-[3px] border-current border-r-transparent ${className}`}
    />
  );
}

/** Ecrã de carregamento (sem animação). */
export function PageLoader({ label = t("A carregar…") }) {
  return (
    <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-fg-3" role="status">
      <ThemedIcon emoji="🛒" icon={ShoppingCart} emojiClassName="text-5xl" iconClassName="h-6 w-6" />
      <p className="text-sm font-meta">{label}</p>
    </div>
  );
}
