/**
 * Normaliza o nome de um produto para comparar: "  Arroz Agulha " e "arroz-agulha" → "arroz agulha".
 * Tem de dar o mesmo resultado que TextUtils.normalize no backend (o campo "key" dos itens).
 */
export function normalizeName(value = "") {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
