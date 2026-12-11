"use client";

import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_LANGUAGE, isLanguage, saveLanguage, setCurrentLanguage, storedLanguage } from "@/lib/i18n";

const LanguageContext = createContext(null);

/**
 * Idioma da app (ver lib/i18n.js).
 * A página vem do servidor em PT-PT. Depois de abrir, aplica o idioma deste dispositivo e redesenha
 * o que está dentro (key), para todos os t() usarem o idioma novo. Assim não há diferenças entre o
 * HTML do servidor e o primeiro desenho no browser (o que daria erro de hidratação).
 */
export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(DEFAULT_LANGUAGE);

  useEffect(() => {
    const saved = storedLanguage();
    setCurrentLanguage(saved);
    setLanguageState(saved);
  }, []);

  const setLanguage = useCallback((id) => {
    if (!isLanguage(id)) return;
    saveLanguage(id);
    setCurrentLanguage(id);
    setLanguageState(id);
  }, []);

  const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage]);
  return (
    <LanguageContext.Provider value={value}>
      <Fragment key={language}>{children}</Fragment>
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage tem de ser usado dentro de <LanguageProvider>");
  return ctx;
}
