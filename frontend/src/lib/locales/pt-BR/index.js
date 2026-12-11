import app from "./app";
import items from "./items";
import lists from "./lists";
import { CLIENT_MESSAGES, PT_BR_SERVER_PATTERNS, SERVER_MESSAGES } from "./server";

/**
 * Português do Brasil: só os textos que mudam em relação a PT-PT (os outros ficam iguais).
 * Divididos por zona da app:
 *  - app.js: entrar, família, gastos, preços, navegação e peças gerais;
 *  - lists.js: página inicial, listas e grupos;
 *  - items.js: página de uma lista, itens e finalizar compra;
 *  - server.js: mensagens de erro do servidor.
 */
export const PT_BR = { ...app, ...lists, ...items, ...SERVER_MESSAGES, ...CLIENT_MESSAGES };
export { PT_BR_SERVER_PATTERNS };
