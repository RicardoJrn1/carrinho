import { SECTIONS, sectionOf } from "./catalog";
import { formatEuro, formatQuantity } from "./format";
import { t } from "./i18n";
import { findStore, storeKey } from "./stores";
import { computeTotals } from "./totals";

/**
 * Texto da lista para partilhar (WhatsApp, SMS, notas…), com a formatação do WhatsApp:
 * *negrito* e ~riscado~. Itens por mercado (listas "sem preferência") e por secção da loja.
 *
 *   🛒 *Semana* — Pingo Doce
 *
 *   🥕 Frutas e legumes
 *   • 1,5 kg Bananas
 *   • 2× Iogurtes
 *   ✅ No carrinho
 *   • ~Leite~
 *
 *   Previsto: 12,40 €
 */
export function listToText(list, stores, { bySection = true } = {}) {
  const lines = [];
  const title = list.storeId != null ? `🛒 *${list.name}* — ${findStore(stores, list.storeId).name}` : `🛒 *${list.name}*`;
  lines.push(title);

  // Agrupa por mercado (pela ordem dos mercados; "sem mercado" no fim).
  const byStore = new Map();
  for (const item of list.items) {
    const key = storeKey(item.storeId);
    if (!byStore.has(key)) byStore.set(key, []);
    byStore.get(key).push(item);
  }
  const order = [...stores.map((s) => storeKey(s.id)), "none"];
  const groups = [...byStore.entries()].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b));
  const showStores = list.storeId == null && groups.length > 0;

  for (const [, items] of groups) {
    lines.push("");
    if (showStores) lines.push(`*${findStore(stores, items[0].storeId).name}*`);
    const todo = items.filter((i) => !i.checked);
    const done = items.filter((i) => i.checked);
    if (bySection) {
      for (const section of SECTIONS) {
        const inSection = todo.filter((i) => sectionOf(i.name, i.category).id === section.id);
        if (!inSection.length) continue;
        lines.push(`${section.emoji} ${t(section.name)}`);
        inSection.forEach((i) => lines.push(`• ${itemText(i)}`));
      }
    } else {
      todo.forEach((i) => lines.push(`• ${itemText(i)}`));
    }
    if (done.length) {
      lines.push("✅ No carrinho");
      done.forEach((i) => lines.push(`• ~${itemText(i)}~`));
    }
  }

  const totals = computeTotals(list.items);
  if (totals.estimate > 0) {
    lines.push("", `Previsto: ${totals.estimated > 0 ? "~" : ""}${formatEuro(totals.estimate)}`);
  }
  return lines.join("\n");
}

/** "1,5 kg Bananas", "2× Leite (marca branca)", "Pão" */
function itemText(item) {
  const qty = Number(item.quantity) || 1;
  const name = item.storeBrand ? t("{name} (marca branca)", { name: item.name }) : item.name;
  if (item.unit && item.unit !== "un") return `${formatQuantity(qty)} ${item.unit} ${name}`;
  return qty !== 1 ? `${formatQuantity(qty)}× ${name}` : name;
}

/**
 * Partilha um texto: no telemóvel abre o menu de partilha do sistema (WhatsApp, Mensagens…);
 * onde não existe, abre o WhatsApp (web) com o texto.
 * Devolve "shared" | "cancelled" | "whatsapp".
 */
export async function shareText(title, text) {
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch (e) {
      if (e?.name === "AbortError") return "cancelled";
      /* partilha indisponível: segue para o WhatsApp */
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  return "whatsapp";
}
