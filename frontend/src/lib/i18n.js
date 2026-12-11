import { createElement, Fragment } from "react";
import { PT_BR, PT_BR_SERVER_PATTERNS } from "@/lib/locales/pt-BR";

/**
 * Idiomas da app: Português de Portugal (o texto escrito no código) e Português do Brasil.
 *
 * Como traduzir um texto:
 *  - no código escreve-se o texto em PT-PT dentro de t(): t("Guardar") ou t("Grupo «{name}» criado", { name });
 *  - em lib/locales/pt-BR/ fica a versão do Brasil, com o texto PT-PT exato como chave: { "Guardar": "Salvar" };
 *  - só precisam de t() os textos que mudam no Brasil (a maioria é igual nos dois);
 *  - texto em constantes fora dos componentes: marque-o com msg("…") e traduza onde é mostrado, com t(constante);
 *  - o primeiro argumento de t()/msg() é sempre um texto fixo entre aspas (o script de verificação procura-os).
 *
 * A escolha fica guardada neste dispositivo. Sem escolha, segue o idioma do browser.
 * O idioma ativo muda com setCurrentLanguage (ver context/LanguageContext.js, que redesenha a app).
 */

export const LANGUAGES = [
  { id: "pt-PT", label: "Português (Portugal)", short: "PT" },
  { id: "pt-BR", label: "Português (Brasil)", short: "BR" },
];
export const DEFAULT_LANGUAGE = "pt-PT";
const STORAGE_KEY = "carrinho.idioma";

let current = DEFAULT_LANGUAGE;

export const isLanguage = (id) => LANGUAGES.some((l) => l.id === id);

export const getCurrentLanguage = () => current;

/** Muda o idioma usado por t(). Só o LanguageProvider deve chamar (ele redesenha a app a seguir). */
export function setCurrentLanguage(id) {
  current = isLanguage(id) ? id : DEFAULT_LANGUAGE;
  if (typeof document !== "undefined") document.documentElement.lang = current;
}

/** O idioma escolhido neste dispositivo; sem escolha, o do browser (pt-BR → Brasil, o resto → Portugal). */
export function storedLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLanguage(saved)) return saved;
  } catch {
    /* sem armazenamento */
  }
  const browser = typeof navigator !== "undefined" ? navigator.languages?.[0] || navigator.language || "" : "";
  return browser.toLowerCase() === "pt-br" ? "pt-BR" : DEFAULT_LANGUAGE;
}

export function saveLanguage(id) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* sem armazenamento: vale só até fechar a página */
  }
}

/**
 * Texto no idioma ativo. text é o texto em PT-PT; {nome} é substituído por params.nome.
 * Se algum valor de params for um elemento React, devolve uma lista de nós (para usar dentro de JSX).
 */
export function t(text, params) {
  const translated = current === "pt-BR" && PT_BR[text] !== undefined ? PT_BR[text] : text;
  return params ? interpolate(translated, params) : translated;
}

/** Marca um texto para tradução sem o traduzir já (para constantes fora dos componentes). Mostre-o com t(). */
export const msg = (text) => text;

/** Mensagens de erro do servidor (vêm sempre em PT-PT): exatas no dicionário ou por padrão (com partes variáveis). */
export function translateServerMessage(message) {
  if (current !== "pt-BR" || !message) return message;
  if (PT_BR[message] !== undefined) return PT_BR[message];
  for (const [pattern, replacement] of PT_BR_SERVER_PATTERNS) {
    if (pattern.test(message)) return message.replace(pattern, replacement);
  }
  return message;
}

function interpolate(text, params) {
  const parts = text.split(/\{(\w+)\}/); // índices ímpares = nomes
  const hasElements = Object.values(params).some((v) => v !== null && typeof v === "object");
  if (!hasElements) return parts.map((p, i) => (i % 2 ? String(params[p] ?? "") : p)).join("");
  return parts.map((p, i) => createElement(Fragment, { key: i }, i % 2 ? params[p] : p));
}
