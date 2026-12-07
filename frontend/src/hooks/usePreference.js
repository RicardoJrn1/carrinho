"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Preferência guardada neste dispositivo (localStorage), ex.: agrupar a lista por secção.
 * Começa com o valor predefinido e lê o guardado depois de montar (sem diferenças entre servidor e browser).
 */
export function usePreference(key, defaultValue) {
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) setValue(JSON.parse(saved));
    } catch {
      /* sem acesso ao armazenamento: fica o predefinido */
    }
  }, [key]);

  const update = useCallback(
    (next) => {
      setValue(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* sem acesso ao armazenamento: vale só nesta página */
      }
    },
    [key],
  );

  return [value, update];
}
