import { formatEuro, formatQuantity } from "./format";

/** Unidades do tamanho da embalagem. */
export const PACK_UNITS = ["g", "kg", "ml", "L"];

/**
 * Preço por kg ou por litro, para comparar embalagens de tamanhos diferentes
 * (ex.: 1 kg a 1,29 € vs 500 g a 0,79 € → 1,29 €/kg vs 1,58 €/kg).
 * Tem de dar os mesmos resultados que PackSize.java no backend.
 *
 *  - vendido ao kg / L: o próprio preço; ao g: × 1000;
 *  - à unidade / embalagem com tamanho: preço ÷ tamanho em kg (ou L).
 * Devolve { value, unit: "kg" | "L" } ou null se não der para saber.
 */
export function pricePerBase({ unitPrice, unit, packSize, packUnit }) {
  if (unitPrice == null || unitPrice === "") return null;
  const price = Number(unitPrice);
  if (unit === "kg" || unit === "L") return { value: price, unit };
  if (unit === "g") return { value: price * 1000, unit: "kg" };
  const size = Number(packSize);
  if (!packSize || !(size > 0) || !packUnit) return null;
  if (packUnit === "g") return { value: price / (size / 1000), unit: "kg" };
  if (packUnit === "ml") return { value: price / (size / 1000), unit: "L" };
  if (packUnit === "kg" || packUnit === "L") return { value: price / size, unit: packUnit };
  return null;
}

/** "1,58 €/kg" */
export function formatPerBase(perBase) {
  return perBase ? `${formatEuro(perBase.value)}/${perBase.unit}` : "";
}

/** "500 g", "1,5 L" */
export function formatPack(packSize, packUnit) {
  return packSize ? `${formatQuantity(packSize)} ${packUnit}` : "";
}

/**
 * Preços guardados (da API /api/prices) comparáveis por kg/L: todos têm preço por kg/L, na mesma medida.
 * Nesse caso compara-se por aí; senão, pelo preço da unidade.
 */
export function comparableByBase(prices) {
  const withBase = prices.filter((p) => p.pricePerBase != null);
  return prices.length > 1 && withBase.length === prices.length && new Set(withBase.map((p) => p.baseUnit)).size === 1;
}
