import { roundCents } from "./format";

/**
 * Cálculos da "calculadora" para um conjunto de itens.
 *  - cart:      soma dos itens riscados com preço anotado (é o valor da compra ao finalizar)
 *  - cartEstimate: o mesmo, contando também a estimativa dos riscados sem preço (o que se mostra)
 *  - cartEstimated: riscados contados pela estimativa → cartEstimate é aproximado ("~")
 *  - estimate:  previsão total da lista (preço anotado, ou último preço conhecido)
 *  - missing:   itens sem preço nem histórico (não entram na estimativa)
 *  - estimated: itens contados pelo último preço conhecido (não anotado) → a previsão é aproximada ("~")
 */
export function computeTotals(items) {
  let cart = 0;
  let cartEstimate = 0;
  let cartEstimated = 0;
  let estimate = 0;
  let missing = 0;
  let estimated = 0;
  let checked = 0;

  for (const item of items) {
    const qty = Number(item.quantity) || 1;
    const price = item.unitPrice ?? item.estimatedUnitPrice;
    if (item.checked) checked++;
    if (item.checked && item.unitPrice != null) cart += qty * Number(item.unitPrice);
    if (item.checked && price != null) cartEstimate += qty * Number(price);
    if (item.checked && item.unitPrice == null && item.estimatedUnitPrice != null) cartEstimated++;
    if (price != null) estimate += qty * Number(price);
    else missing++;
    if (item.unitPrice == null && item.estimatedUnitPrice != null) estimated++;
  }

  return {
    cart: roundCents(cart),
    cartEstimate: roundCents(cartEstimate),
    cartEstimated,
    estimate: roundCents(estimate),
    missing,
    estimated,
    checked,
    count: items.length,
  };
}

export function lineTotal(item) {
  if (item.unitPrice == null) return null;
  return roundCents((Number(item.quantity) || 1) * Number(item.unitPrice));
}
