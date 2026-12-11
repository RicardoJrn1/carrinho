import { CATALOG } from "./catalog";
import { normalizeName } from "./text";

/**
 * Lê o texto de uma nota de compras (talão) colado pelo administrador, para importar os preços
 * como preços estimados de um mercado (ver app/app/admin/importar).
 *
 * Cada linha com um preço no fim é um produto, ex.:
 *   "Arroz Basmati PD (2 un.)	3,78"   → Arroz basmati, 1,89 €/un, marca própria
 *   "Coxa de frango s/pele s/osso (0,638 kg)	3,82" → Coxas de frango, 5,99 €/kg
 *   "Filetes de pescada congelados 800g	6,99" → embalagem de 800 g
 * Linhas sem preço, cabeçalhos, totais e descontos são ignorados.
 * O mesmo produto repetido (ex.: várias embalagens pesadas) fica numa só linha, com o preço médio.
 */

/** Marcas próprias de cada mercado (palavra na linha da nota → item de marca própria). */
const STORE_BRANDS = {
  "pingo doce": ["PD", "Pingo Doce"],
  continente: ["Continente", "CNT"],
  auchan: ["Auchan", "Polegar"],
  lidl: ["Milbona", "Chef Select", "Cien"],
  aldi: ["Milsani", "Golden Seed"],
  mercadona: ["Hacendado", "Deliplus", "Bosque Verde"],
  intermarche: ["Pouce", "Chabrior", "Top Budget"],
};

const IGNORED = /^(produto|nota|resumo|total|subtotal|desconto|descontos|poupan|iva|multibanco|mb way|troco|pagamento|cart[aã]o|n\.?º|nif|contribuinte)\b/i;
const PRICE_AT_END = /^(.*?\S)[\t ]+(?:€\s*)?(-?\d{1,5}[.,]\d{2})\s*€?\s*$/;
const WEIGHT = /\(\s*(\d+(?:[.,]\d+)?)\s*kg\s*\)/i;
const COUNT = /\(\s*(\d+)\s*un\.?\s*\)/i;
const MULTI_PACK = /(\d+)\s*x\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/i;
const PACK = /(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/i;
/** Palavras que não distinguem produtos na comparação com o catálogo. */
const STOP_WORDS = new Set(["de", "da", "do", "das", "dos", "com", "sem", "para", "em", "e", "a", "o", "s"]);

const toNumber = (value) => Number(String(value).replace(",", "."));
const round2 = (value) => Math.round(value * 100) / 100;

/** "1,5" + "l" → { size: 1.5, unit: "L" }; "33" + "cl" → 330 ml */
function pack(size, unit) {
  const u = unit.toLowerCase();
  if (u === "cl") return { size: size * 10, unit: "ml" };
  if (u === "l") return { size, unit: "L" };
  return { size, unit: u };
}

function storeBrandMarkers(storeName) {
  return STORE_BRANDS[normalizeName(storeName)] ?? [];
}

function hasWord(text, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}])${escaped}($|[^\\p{L}])`, "iu").test(text);
}

/** Uma linha da nota → { original, name, total, weight, count, packSize, packUnit, storeBrand } ou null. */
export function parseLine(line, storeName = "") {
  const text = line.replace(/\s+$/, "");
  const match = text.trim().match(PRICE_AT_END);
  if (!match || IGNORED.test(text.trim())) return null;
  const total = toNumber(match[2]);
  if (!(total > 0)) return null;

  let rest = match[1];
  const weight = rest.match(WEIGHT);
  rest = rest.replace(WEIGHT, " ");
  const count = rest.match(COUNT);
  rest = rest.replace(COUNT, " ");

  let packInfo = null;
  const multi = rest.match(MULTI_PACK);
  if (multi) {
    packInfo = pack(Number(multi[1]) * toNumber(multi[2]), multi[3]);
    rest = rest.replace(MULTI_PACK, " ");
  } else {
    const single = rest.match(PACK);
    if (single) {
      packInfo = pack(toNumber(single[1]), single[2]);
      rest = rest.replace(PACK, " ");
    }
  }

  const markers = storeBrandMarkers(storeName);
  const storeBrand = markers.some((m) => hasWord(rest, m));
  for (const m of markers) rest = rest.replace(new RegExp(m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), " ");

  const words = rest
    .split(/\s+/)
    .filter(Boolean)
    // Siglas da etiqueta (ex.: "ATP", "LS", "NF") e unidades soltas ("kg") não fazem parte do nome.
    .filter((w) => !/^[A-ZÀ-Ú]{2,5}\.?$/.test(w) && !/^(kg|g|un\.?)$/i.test(w));
  let name = words.join(" ").replace(/^[\s.,;:/-]+|[\s.,;:/-]+$/g, "");
  if (!name) name = match[1].trim();
  name = name.charAt(0).toUpperCase() + name.slice(1);

  return {
    original: text.trim(),
    name,
    total,
    weight: weight ? toNumber(weight[1]) : null,
    count: count ? Number(count[1]) : 1,
    packSize: weight ? null : (packInfo?.size ?? null),
    packUnit: weight ? null : (packInfo?.unit ?? null),
    storeBrand,
  };
}

// ---------- Catálogo ----------

const CATALOG_ENTRIES = CATALOG.flatMap((category) =>
  category.items.map((item) => {
    const name = Array.isArray(item) ? item[0] : item;
    return { name, words: normalizeName(name).split(" ").filter((w) => !STOP_WORDS.has(w)) };
  }),
);

/** "coxa" ~ "coxas", "laranja" ~ "laranjas", "ovo" ~ "ovos" */
function sameWord(a, b) {
  if (a === b || a === `${b}s` || b === `${a}s`) return true;
  return Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a));
}

/**
 * O item do catálogo que corresponde a um nome da nota: todas as palavras do item têm de aparecer no nome
 * ("Coxa de frango s/pele" → "Coxas de frango"; "Lombo de vaca" não é "Lombo de porco").
 * Entre vários, o mais específico (com mais palavras). null se nenhum.
 */
export function catalogMatch(name) {
  const words = normalizeName(name).split(" ").filter((w) => w && !STOP_WORDS.has(w));
  let best = null;
  for (const entry of CATALOG_ENTRIES) {
    if (!entry.words.length) continue;
    if (!entry.words.every((ew) => words.some((w) => sameWord(w, ew)))) continue;
    if (!best || entry.words.length > best.words.length) best = entry;
  }
  return best?.name ?? null;
}

// ---------- Nota inteira ----------

/**
 * Texto da nota → produtos para rever:
 * { id, original, receiptName, name, inCatalog, unitPrice, unit: "kg" | "un", packSize, packUnit, storeBrand, include }
 */
export function parseReceipt(text, storeName = "") {
  const lines = text
    .split(/\r?\n/)
    .map((line) => parseLine(line, storeName))
    .filter(Boolean);

  // Junta o mesmo produto (mesmo nome — já o do catálogo —, forma de venda e embalagem): soma preços e pesos/unidades.
  const groups = new Map();
  for (const l of lines) {
    const unit = l.weight ? "kg" : "un";
    const match = catalogMatch(l.name);
    const name = match ?? l.name;
    const key = [normalizeName(name), unit, l.packSize, l.packUnit].join("|");
    const g = groups.get(key);
    if (g) {
      g.total += l.total;
      g.amount += l.weight ?? l.count;
      g.originals.push(l.original);
      g.receiptNames.add(l.name);
      g.storeBrand ||= l.storeBrand;
    } else {
      groups.set(key, {
        ...l,
        name,
        inCatalog: match != null,
        unit,
        amount: l.weight ?? l.count,
        originals: [l.original],
        receiptNames: new Set([l.name]),
      });
    }
  }

  return [...groups.values()].map((g, index) => ({
    id: index + 1,
    original: g.originals.join("\n"),
    receiptName: [...g.receiptNames].join(" / "),
    name: g.name,
    inCatalog: g.inCatalog,
    unitPrice: round2(g.total / g.amount),
    unit: g.unit,
    packSize: g.packSize,
    packUnit: g.packUnit,
    storeBrand: g.storeBrand,
    include: true,
  }));
}

/** "800 g" / "1,5 L" / "2x75g" → { packSize, packUnit } (vazio → nulls); undefined se não perceber. */
export function parsePack(text) {
  const value = (text ?? "").trim();
  if (!value) return { packSize: null, packUnit: null };
  const multi = value.match(MULTI_PACK);
  const single = value.match(PACK);
  if (multi) {
    const p = pack(Number(multi[1]) * toNumber(multi[2]), multi[3]);
    return { packSize: p.size, packUnit: p.unit };
  }
  if (single && single[0].length >= value.replace(/\s/g, "").length - 1) {
    const p = pack(toNumber(single[1]), single[2]);
    return { packSize: p.size, packUnit: p.unit };
  }
  return undefined;
}
