import { ShoppingBasket } from "lucide-react";
import Image from "next/image";
import ThemedIcon from "@/components/ui/ThemedIcon";
import { storeInitials } from "@/lib/stores";
import { storeLogo } from "@/lib/storeLogos";

/**
 * Ícone de um mercado: o logótipo, se existir (ver lib/storeLogos.js).
 * Sem logótipo: iniciais (Cartoon: na cor do mercado; Moderno: neutro).
 * "Sem preferência" (id null): cesto.
 * shape: "circle" (padrão) ou "square" (cantos arredondados, para ícones de listas).
 */
export default function StoreBadge({ store, size = 36, shape = "circle", className = "" }) {
  const logo = storeLogo(store);
  const radius = shape === "circle" ? "rounded-full" : "rounded-tile";

  if (logo) {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-white ${radius} ${className}`}
        style={{ width: size, height: size }}
        aria-hidden
      >
        <Image
          src={logo.src}
          alt=""
          width={size}
          height={size}
          unoptimized
          draggable={false}
          className="h-full w-full object-contain"
          style={{ padding: logo.padding ? Math.max(1, size * logo.padding) : 0 }}
        />
        {/* contorno subtil para logótipos com fundo branco não se perderem no fundo */}
        <span className={`pointer-events-none absolute inset-0 border border-black/10 ${radius}`} />
      </span>
    );
  }

  const isNone = store.id === null || store.id === undefined;
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center heading ${radius}
        cartoon:bg-[var(--store)] cartoon:text-fg moderno:border moderno:border-line moderno:bg-subtle moderno:text-fg-2 ${className}`}
      style={{ "--store": store.color, width: size, height: size, fontSize: size * 0.36 }}
      aria-hidden
    >
      {isNone ? (
        <ThemedIcon
          emoji={store.emoji}
          icon={ShoppingBasket}
          emojiClassName="leading-none"
          iconClassName="h-[50%] w-[50%]"
        />
      ) : store.emoji ? (
        <>
          <span className="leading-none moderno:hidden" style={{ fontSize: size * 0.5 }}>
            {store.emoji}
          </span>
          <span className="cartoon:hidden">{storeInitials(store.name)}</span>
        </>
      ) : (
        storeInitials(store.name)
      )}
    </span>
  );
}
