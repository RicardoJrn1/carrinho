/**
 * Logótipos dos mercados (ficheiros em public/logos/).
 *
 * A ligação é feita pelo NOME do mercado (sem acentos e sem maiúsculas), por isso
 * um mercado personalizado chamado "Lidl" também mostra o logótipo.
 *
 * Para adicionar/trocar um logótipo: coloque o ficheiro em public/logos/ e acrescente aqui uma linha.
 *   padding: margem interna (fração do tamanho) — use em logótipos que tocam nas bordas ou que são
 *            largos (só texto), para não serem cortados pelo círculo.
 *
 * Os logótipos são marcas registadas dos respetivos mercados; aqui servem só para os identificar.
 */
const LOGOS = {
  "pingo doce": { src: "/logos/pingo-doce.png", padding: 0 },
  continente: { src: "/logos/continente.webp", padding: 0 },
  intermarche: { src: "/logos/intermarche.svg", padding: 0.1 },
  lidl: { src: "/logos/lidl.svg", padding: 0 },
  aldi: { src: "/logos/aldi.png", padding: 0 },
  mercadona: { src: "/logos/mercadona.png", padding: 0.03 },
  auchan: { src: "/logos/auchan.png", padding: 0.14 },
  normal: { src: "/logos/normal.svg", padding: 0.1 },
  homa: { src: "/logos/homa.png", padding: 0 },
};

function normalize(name) {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

/** Devolve { src, padding } ou null se o mercado não tiver logótipo. */
export function storeLogo(store) {
  if (!store?.name) return null;
  return LOGOS[normalize(store.name)] ?? null;
}
