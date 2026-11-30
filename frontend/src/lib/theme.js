/**
 * Temas visuais (as cores e formas de cada um estão em app/globals.css).
 * A escolha fica guardada neste dispositivo (localStorage).
 */
export const THEMES = [
  { id: "moderno", label: "Moderno", description: "Neutro e discreto" },
  { id: "moderno-escuro", label: "Moderno escuro", description: "Para a noite" },
  { id: "cartoon", label: "Cartoon", description: "Pastel e divertido" },
];

export const DEFAULT_THEME = "moderno";
export const THEME_STORAGE_KEY = "carrinho.theme";

export function isTheme(id) {
  return THEMES.some((t) => t.id === id);
}

/**
 * Script que corre antes de a página ser desenhada (ver app/layout.js),
 * para aplicar o tema guardado sem "piscar" o tema errado.
 */
export const themeBootScript = `try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(${JSON.stringify(
  THEMES.map((t) => t.id),
)}.indexOf(t)<0)t=${JSON.stringify(DEFAULT_THEME)};document.documentElement.setAttribute("data-theme",t)}catch(e){}`;
