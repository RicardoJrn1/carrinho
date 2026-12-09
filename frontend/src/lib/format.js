const euro = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
const shortDate = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "short" });
const longDate = new Intl.DateTimeFormat("pt-PT", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatEuro(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  return euro.format(Number(value));
}

export function formatShortDate(iso) {
  return iso ? shortDate.format(new Date(iso)) : "";
}

export function formatLongDate(iso) {
  return iso ? longDate.format(new Date(iso)) : "";
}

/** "1", "1,5", "0,25" — sem zeros à direita. */
export function formatQuantity(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  return n.toLocaleString("pt-PT", { maximumFractionDigits: 3 });
}

/** plural(1, "item", "itens") → "1 item"; plural(3, …) → "3 itens". */
export function plural(count, one, many) {
  return `${count} ${Number(count) === 1 ? one : many}`;
}

/** Arredonda a cêntimos, evitando 0.1 + 0.2 = 0.30000000000000004 */
export function roundCents(value) {
  return Math.round(Number(value) * 100) / 100;
}

/** "ana" → "Ana" (para mostrar nomes de utilizador). */
export function capitalize(text = "") {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Bom dia";
  if (h < 20) return "Boa tarde";
  return "Boa noite";
}

/** ["Ana"] → "Ana"; ["Ana", "Rui"] → "Ana e Rui"; ["Ana", "Rui", "Eva"] → "Ana, Rui e Eva" */
export function joinNames(names = []) {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}
