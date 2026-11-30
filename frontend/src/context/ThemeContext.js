"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_THEME, isTheme, THEME_STORAGE_KEY } from "@/lib/theme";

const ThemeContext = createContext(null);

/** Tema visual ativo. O atributo data-theme do <html> é a fonte de verdade (aplicado já no arranque). */
export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(DEFAULT_THEME);

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (isTheme(current)) setThemeState(current);
    syncBrowserColor();
  }, []);

  const setTheme = useCallback((id) => {
    if (!isTheme(id)) return;
    document.documentElement.setAttribute("data-theme", id);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, id);
    } catch {
      /* sem armazenamento: o tema vale só até fechar a página */
    }
    setThemeState(id);
    syncBrowserColor();
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme tem de ser usado dentro de <ThemeProvider>");
  return ctx;
}

/** A barra do browser no telemóvel acompanha a cor de fundo do tema. */
function syncBrowserColor() {
  const color = getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim();
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && color) meta.setAttribute("content", color);
}
