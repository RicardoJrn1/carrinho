/** A partir daqui (80% do orçamento) a app avisa que está quase gasto. */
export const WARN_AT = 0.8;

/**
 * Estado do orçamento mensal: quanto já foi gasto e quanto falta.
 * level: "ok" | "warning" (>= 80%) | "over" (passou). null se não há orçamento.
 */
export function budgetStatus(spent, budget) {
  const total = Number(budget);
  if (!budget || !(total > 0)) return null;
  const used = Number(spent) || 0;
  const ratio = used / total;
  return {
    spent: used,
    budget: total,
    ratio,
    pct: Math.round(ratio * 100),
    remaining: total - used,
    level: ratio > 1 ? "over" : ratio >= WARN_AT ? "warning" : "ok",
  };
}

/** "2026-12" → "dezembro" (long) ou "dez" (short). */
export function monthName(yearMonth, style = "long") {
  const [year, month] = yearMonth.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("pt-PT", { month: style }).replace(".", "");
}

/** Doações comuns na caixa ao finalizar uma compra (em cêntimos): 1 €, 2 €, 5 €. */
export const DONATIONS = [100, 200, 500];
