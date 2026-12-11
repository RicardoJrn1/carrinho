import {
  Apple,
  Bath,
  Bean,
  Beef,
  Candy,
  Carrot,
  Croissant,
  CupSoda,
  House,
  Milk,
  PawPrint,
  ShoppingBasket,
  Snowflake,
  SprayCan,
  Wheat,
  UtensilsCrossed,
} from "lucide-react";
import { msg } from "./i18n";
import { normalizeName } from "./text";

/**
 * Catálogo de itens comuns nos supermercados em Portugal, para adicionar à lista sem escrever.
 *
 * Cada item é um nome, ou [nome, "sinónimos"] — os sinónimos só servem para a pesquisa
 * (ex.: quem escreve "macarrão" encontra as massas; "presunto" encontra o fiambre).
 * keywords: palavras que, num nome escrito à mão, mandam o item para esta secção
 * (ex.: "Biscoitos de manteiga" → Doces e snacks), mesmo que o produto não esteja no catálogo.
 * Para acrescentar itens ou palavras basta editar esta lista.
 */
export const CATALOG = [
  {
    id: "arroz-massa",
    name: msg("Arroz e massa"),
    emoji: "🍝",
    icon: Wheat,
    items: [
      "Arroz agulha",
      "Arroz carolino",
      "Arroz basmati",
      "Arroz vaporizado",
      "Arroz integral",
      "Arroz jasmim",
      ["Arroz arbóreo", "risotto risoto"],
      ["Esparguete", "macarrao espaguete massa"],
      ["Esparguete fino", "macarrao espaguete massa cabelo de anjo"],
      ["Penne", "macarrao massa pene"],
      ["Espirais", "macarrao massa fusilli parafuso"],
      ["Macarronete", "macarrao massa"],
      ["Cotovelinhos", "macarrao massa cotovelo"],
      ["Lacinhos", "macarrao massa farfalle gravatinha"],
      ["Massa de letras", "macarrao sopa"],
      ["Estrelinhas", "macarrao massa sopa"],
      ["Aletria", "macarrao massa"],
      ["Lasanha", "macarrao massa lasagna"],
      ["Tagliatelle", "macarrao massa talharim"],
      ["Massa chinesa", "macarrao noodles miojo"],
      ["Massa fresca", "macarrao"],
      ["Cuscuz", "couscous"],
    ],
  },
  {
    id: "leguminosas",
    name: "Feijão e enlatados",
    emoji: "🫘",
    icon: Bean,
    items: [
      "Feijão branco",
      ["Feijão encarnado", "vermelho"],
      "Feijão preto",
      ["Feijão catarino", "marrom castanho"],
      ["Feijão carioca", "marrom castanho"],
      "Feijão frade",
      "Feijão manteiga",
      ["Grão-de-bico", "grao de bico"],
      "Lentilhas",
      ["Ervilhas", "lata"],
      ["Milho doce", "lata"],
      ["Atum em lata", "conserva"],
      ["Sardinhas em lata", "conserva"],
      ["Salsichas", "lata"],
      ["Polpa de tomate", "molho"],
      ["Tomate pelado", "lata"],
      ["Concentrado de tomate", "extrato massa"],
      ["Cogumelos em lata", "champignon"],
    ],
  },
  {
    id: "mercearia",
    name: "Mercearia",
    emoji: "🧂",
    icon: UtensilsCrossed,
    items: [
      "Açúcar",
      ["Açúcar amarelo", "mascavo"],
      "Sal",
      "Sal grosso",
      "Azeite",
      ["Óleo", "girassol"],
      "Vinagre",
      ["Farinha de trigo", "farinha"],
      ["Farinha de mandioca", "farofa"],
      ["Amido de milho", "maizena maisena"],
      "Fermento",
      ["Pão ralado", "farinha de rosca"],
      ["Caldo de galinha", "knorr tempero"],
      ["Pimenta", "tempero"],
      ["Orégãos", "oregano tempero"],
      ["Colorau", "paprica pimentao doce tempero"],
      ["Louro", "tempero"],
      "Maionese",
      "Ketchup",
      "Mostarda",
      "Café",
      ["Café em cápsulas", "capsulas nespresso dolce gusto"],
      "Chá",
      ["Cacau em pó", "chocolate nesquik achocolatado"],
      "Cereais",
      ["Flocos de aveia", "aveia"],
      ["Compota", "geleia doce"],
      "Mel",
      ["Leite condensado", "lata"],
    ],
  },
  {
    id: "doces",
    name: "Doces e snacks",
    emoji: "🍪",
    icon: Candy,
    keywords:
      "biscoito bolacha chocolate chocolatada gomas guloseima rebucado caramelo bombom snack chips pipoca wafer barrita nutella sobremesa pudim gelatina doce marshmallow tremoco amendoim",
    items: [
      ["Bolachas", "biscoitos"],
      ["Bolachas Maria", "biscoitos"],
      ["Bolachas de chocolate", "biscoitos"],
      ["Chocolate", "tablete"],
      ["Gomas", "guloseimas"],
      ["Batatas fritas de pacote", "chips snacks"],
      "Pipocas",
      ["Frutos secos", "amendoins nozes amendoas cajus"],
      ["Barras de cereais", "barritas"],
      ["Sobremesas", "pudim gelatina mousse"],
    ],
  },
  {
    id: "lacticinios",
    name: "Leite, queijo e ovos",
    emoji: "🥛",
    icon: Milk,
    items: [
      "Leite meio-gordo",
      ["Leite magro", "desnatado"],
      ["Leite gordo", "integral"],
      "Leite sem lactose",
      ["Bebida de aveia", "leite vegetal"],
      ["Bebida de soja", "leite vegetal"],
      ["Iogurtes naturais", "danone"],
      "Iogurtes de aromas",
      "Iogurtes gregos",
      "Iogurtes líquidos",
      ["Queijo flamengo", "queijo prato mussarela fatiado"],
      ["Queijo fresco", "queijo minas"],
      ["Queijo ralado", "parmesao"],
      ["Queijo mozzarella", "mussarela"],
      "Requeijão",
      "Manteiga",
      "Margarina",
      ["Natas", "creme de leite"],
      ["Natas para bater", "chantilly creme de leite fresco"],
      "Ovos",
    ],
  },
  {
    id: "padaria",
    name: "Padaria",
    emoji: "🥖",
    icon: Croissant,
    items: [
      "Pão",
      ["Papo-secos", "pao frances carcacas"],
      ["Pão de forma", "pao de fatia"],
      "Pão de forma integral",
      ["Tostas", "torradas"],
      "Croissants",
      ["Tortilhas", "wraps"],
      "Bolo",
    ],
  },
  {
    id: "frutas-legumes",
    name: msg("Frutas e legumes"),
    emoji: "🥕",
    icon: Carrot,
    items: [
      "Bananas",
      "Maçãs",
      "Peras",
      "Laranjas",
      ["Tangerinas", "mexerica bergamota"],
      "Limões",
      "Uvas",
      "Morangos",
      "Melão",
      "Melancia",
      ["Ananás", "abacaxi"],
      "Kiwis",
      "Abacate",
      "Manga",
      ["Papaia", "mamao"],
      "Batatas",
      "Batata-doce",
      "Cebolas",
      "Alho",
      "Tomates",
      "Alface",
      "Cenouras",
      ["Courgette", "abobrinha"],
      ["Pimentos", "pimentao"],
      ["Brócolos", "brocolis"],
      "Couve",
      "Espinafres",
      "Pepino",
      "Abóbora",
      "Cogumelos",
      "Salsa",
      "Coentros",
    ],
  },
  {
    id: "talho-peixe",
    name: msg("Carne, peixe e charcutaria"),
    emoji: "🍗",
    icon: Beef,
    items: [
      ["Peito de frango", "file"],
      "Frango inteiro",
      ["Coxas de frango", "sobrecoxa"],
      ["Carne picada", "carne moida"],
      "Bifes de vaca",
      "Bifes de peru",
      ["Febras de porco", "bisteca"],
      "Lombo de porco",
      ["Entrecosto", "costela"],
      "Chouriço",
      ["Fiambre", "presunto"],
      ["Presunto", "presunto cru parma"],
      "Bacon",
      ["Salmão", "peixe"],
      ["Bacalhau", "peixe"],
      ["Pescada", "peixe"],
      ["Dourada", "peixe"],
      ["Camarão", "marisco"],
    ],
  },
  {
    id: "congelados",
    name: "Congelados",
    emoji: "🧊",
    icon: Snowflake,
    items: [
      "Legumes congelados",
      "Ervilhas congeladas",
      "Batatas fritas congeladas",
      "Pizza",
      ["Douradinhos", "empanado peixe"],
      ["Nuggets", "empanado frango"],
      ["Gelado", "sorvete"],
    ],
  },
  {
    id: "bebidas",
    name: "Bebidas",
    emoji: "🥤",
    icon: CupSoda,
    items: [
      "Água",
      "Água com gás",
      ["Sumo de laranja", "suco"],
      ["Sumos", "suco"],
      ["Refrigerantes", "coca cola pepsi sumol fanta guarana"],
      ["Cerveja", "sagres super bock"],
      "Vinho tinto",
      "Vinho branco",
    ],
  },
  {
    id: "limpeza",
    name: "Limpeza",
    emoji: "🧽",
    icon: SprayCan,
    items: [
      "Detergente da loiça",
      "Detergente da roupa",
      "Amaciador",
      ["Pastilhas da máquina da loiça", "lava loica"],
      ["Lixívia", "agua sanitaria"],
      "Limpa-vidros",
      ["Desengordurante", "multiusos"],
      ["Esfregões", "esponja"],
      ["Rolo de cozinha", "papel toalha"],
      ["Sacos do lixo", "saco de lixo"],
      ["Papel de alumínio", "papel aluminio"],
      ["Película aderente", "plastico filme"],
    ],
  },
  {
    id: "higiene",
    name: "Higiene",
    emoji: "🧴",
    icon: Bath,
    items: [
      "Papel higiénico",
      ["Pasta de dentes", "creme dental"],
      "Escovas de dentes",
      ["Champô", "shampoo xampu"],
      ["Amaciador de cabelo", "condicionador"],
      "Gel de banho",
      "Sabonete",
      ["Desodorizante", "desodorante"],
      ["Lenços de papel", "lencos"],
      "Fraldas",
      ["Toalhitas", "lencos umedecidos"],
      ["Pensos higiénicos", "absorvente"],
    ],
  },
  {
    id: "casa",
    name: "Casa",
    emoji: "🏠",
    icon: House,
    keywords: "pilha lampada vela guardanapo fosforo isqueiro descartavel copo prato talher toalha vaso decoracao cozinha",
    items: [
      "Pilhas",
      "Lâmpadas",
      ["Velas", "velas perfumadas"],
      "Guardanapos",
      ["Fósforos", "isqueiro"],
      ["Sacos de congelação", "sacos zip"],
      ["Pratos e copos descartáveis", "festa"],
    ],
  },
  {
    id: "animais",
    name: "Animais",
    emoji: "🐾",
    icon: PawPrint,
    keywords: "racao cao gato areia animal petisco coleira passaro aquario",
    items: [
      ["Ração para cão", "cao racao"],
      ["Ração para gato", "gato racao"],
      ["Areia para gato", "gato"],
      ["Snacks para animais", "petiscos"],
    ],
  },
];

/** Todos os itens, já preparados para a pesquisa. */
const ENTRIES = CATALOG.flatMap((category) =>
  category.items.map((item) => {
    const [name, aliases = ""] = Array.isArray(item) ? item : [item];
    const key = normalizeName(name);
    return { name, key, category: category.id, words: `${key} ${normalizeName(aliases)}`.split(" ") };
  }),
);

/** Itens de uma categoria: [{ name, key }] */
export function categoryItems(categoryId) {
  return ENTRIES.filter((e) => e.category === categoryId);
}

/**
 * Procura no catálogo. Cada palavra escrita tem de ser o início de uma palavra do item
 * (ou de um sinónimo): "fei pre" → "Feijão preto"; "macarrao" → as massas.
 * Os itens cujo nome começa pelo texto escrito aparecem primeiro.
 */
export function searchCatalog(query, limit = Infinity) {
  const q = normalizeName(query);
  if (!q) return [];
  const terms = q.split(" ");
  const found = ENTRIES.filter((e) => terms.every((t) => e.words.some((w) => w.startsWith(t))));
  const first = found.filter((e) => e.key.startsWith(q));
  const rest = found.filter((e) => !e.key.startsWith(q));
  return [...first, ...rest].slice(0, limit);
}

// ---------- Secções da loja ----------

/** Itens que não se consegue arrumar numa secção. */
export const OTHER_SECTION = { id: "outros", name: "Outros", emoji: "🧺", icon: ShoppingBasket };

/**
 * Ordem das secções ao percorrer um supermercado típico: frescos primeiro,
 * congelados no fim (para não aquecerem no carrinho).
 */
const WALK_ORDER = [
  "frutas-legumes",
  "padaria",
  "talho-peixe",
  "lacticinios",
  "arroz-massa",
  "leguminosas",
  "mercearia",
  "doces",
  "bebidas",
  "limpeza",
  "higiene",
  "casa",
  "animais",
  "congelados",
];
export const SECTIONS = [...WALK_ORDER.map((id) => CATALOG.find((c) => c.id === id)), OTHER_SECTION];

/** Palavras que não dizem nada sobre a secção (ex.: "lata" aparece em várias). */
const GENERIC_WORDS = new Set(["de", "do", "da", "dos", "das", "com", "sem", "para", "em", "lata", "massa", "tempero", "conserva", "doce", "fresco", "fresca", "molho", "file", "pao"]);

/** "bananas" → "banana", "iogurtes" → "iogurte" (para "banana" e "bananas" darem o mesmo). */
const singular = (word) => (word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word);
const singularKey = (key) => key.split(" ").map(singular).join(" ");

/** Para cada palavra, a secção onde aparece mais vezes (empate: a primeira no catálogo). */
function majorityMap(pairs) {
  const counts = new Map();
  for (const [word, category] of pairs) {
    if (!counts.has(word)) counts.set(word, new Map());
    const perCategory = counts.get(word);
    perCategory.set(category, (perCategory.get(category) || 0) + 1);
  }
  const result = new Map();
  for (const [word, perCategory] of counts) {
    result.set(word, [...perCategory.entries()].sort((a, b) => b[1] - a[1])[0][0]);
  }
  return result;
}

const BY_KEY = new Map(ENTRIES.map((e) => [singularKey(e.key), e.category]));
const BY_FIRST_WORD = majorityMap(ENTRIES.map((e) => [singular(e.key.split(" ")[0]), e.category]));
const BY_ANY_WORD = majorityMap(
  ENTRIES.flatMap((e) =>
    e.words.filter((w) => w.length >= 3 && !GENERIC_WORDS.has(w)).map((w) => [singular(w), e.category]),
  ),
);
const SECTION_BY_ID = new Map(SECTIONS.map((s) => [s.id, s]));
/** Palavras-chave de cada secção (ex.: "biscoito" → doces): valem mais do que adivinhar pelo catálogo. */
const BY_KEYWORD = new Map(
  CATALOG.flatMap((c) => (c.keywords || "").split(" ").filter(Boolean).map((w) => [singular(normalizeName(w)), c.id])),
);

/** Secção pelo id ("doces"), ou null. */
export function sectionById(id) {
  return SECTION_BY_ID.get(id) ?? null;
}

/**
 * Secção da loja de um item:
 *  0. a que a família escolheu para este produto (category, guardada no servidor);
 *  1. nome igual a um item do catálogo ("Arroz agulha", "bananas");
 *  2. palavra-chave na primeira palavra ("Biscoitos de manteiga" → doces);
 *  3. primeira palavra de um item do catálogo ("Iogurte de morango" → lacticínios, "Bife do lombo" → talho);
 *  4. palavra-chave ou palavra/sinónimo do catálogo em qualquer posição ("Pacote de gomas", "macarrão");
 *  5. senão, "Outros".
 */
export function sectionOf(name, category) {
  if (category && SECTION_BY_ID.has(category)) return SECTION_BY_ID.get(category);
  const key = singularKey(normalizeName(name));
  if (!key) return OTHER_SECTION;
  const words = key.split(" ");
  const id =
    BY_KEY.get(key) ??
    BY_KEYWORD.get(words[0]) ??
    BY_FIRST_WORD.get(words[0]) ??
    words.map((w) => BY_KEYWORD.get(w)).find(Boolean) ??
    words.map((w) => BY_ANY_WORD.get(w)).find(Boolean) ??
    OTHER_SECTION.id;
  return SECTION_BY_ID.get(id) ?? OTHER_SECTION;
}
