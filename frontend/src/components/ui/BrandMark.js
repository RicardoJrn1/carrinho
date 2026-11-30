import ThemedIcon from "./ThemedIcon";

/** Marca no topo do login / boas-vindas: emoji grande (Cartoon) ou ícone num quadrado (Moderno). */
export default function BrandMark({ icon, emoji }) {
  return (
    <span
      className="inline-flex items-center justify-center
        moderno:h-12 moderno:w-12 moderno:rounded-control moderno:bg-primary moderno:text-on-primary moderno:shadow-soft"
    >
      <ThemedIcon emoji={emoji} icon={icon} emojiClassName="text-6xl leading-none" iconClassName="h-6 w-6" />
    </span>
  );
}
