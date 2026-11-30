/**
 * Mostra um emoji no tema Cartoon e um ícone de traço nos temas Moderno.
 * A troca é feita só com CSS (variantes cartoon:/moderno:), sem "piscar" ao carregar.
 *
 *   <ThemedIcon emoji="🛒" icon={ShoppingCart} iconClassName="h-5 w-5" />
 */
export default function ThemedIcon({ emoji, icon: Icon, emojiClassName = "", iconClassName = "h-5 w-5" }) {
  return (
    <>
      <span aria-hidden className={`moderno:hidden ${emojiClassName}`}>
        {emoji}
      </span>
      <Icon aria-hidden className={`cartoon:hidden ${iconClassName}`} />
    </>
  );
}
