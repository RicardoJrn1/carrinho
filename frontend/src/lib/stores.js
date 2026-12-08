/**
 * Mercado "virtual" para itens sem mercado: "sem preferência" (podem ser comprados em qualquer um).
 * Estes itens aparecem destacados em todas as listas de mercado.
 */
export const NO_STORE = { id: null, name: "Sem preferência", color: "#efe5dc", emoji: "🧺" };

export const STORE_COLORS = [
  "#f7b9b1",
  "#fdd5bd",
  "#fce7a8",
  "#c4e7cc",
  "#c3dbf4",
  "#dccdf2",
  "#f5c6d6",
  "#c4ebe3",
];

export function storeInitials(name = "") {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function findStore(stores, storeId) {
  if (storeId === null || storeId === undefined) return NO_STORE;
  return stores?.find((s) => s.id === storeId) || NO_STORE;
}

/** Chave estável para usar em Maps / tabs, incluindo o "sem mercado". */
export function storeKey(storeId) {
  return storeId === null || storeId === undefined ? "none" : String(storeId);
}
