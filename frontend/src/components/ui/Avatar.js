/**
 * Inicial da pessoa num círculo.
 * Cartoon: na cor pastel da pessoa. Moderno: neutro.
 */
export default function Avatar({ name = "", color = "#f7b9b1", size = 40, className = "" }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full heading ring-2 ring-surface
        cartoon:bg-[var(--avatar)] cartoon:text-fg moderno:bg-subtle moderno:text-fg-2 ${className}`}
      style={{ "--avatar": color, width: size, height: size, fontSize: size * 0.4 }}
      title={name}
      aria-label={name}
    >
      {initial}
    </span>
  );
}
