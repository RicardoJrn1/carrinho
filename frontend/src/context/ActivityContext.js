"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { mutate, SWRConfig } from "swr";

/**
 * Poupança de recursos: depois de IDLE_AFTER_MS sem interação (ou com o separador em segundo plano),
 * a app deixa de fazer pedidos automáticos ao servidor. Assim o backend (Render) pode adormecer e a
 * base de dados (Neon) suspender-se — no plano grátis, as horas de computação são limitadas.
 * Ao primeiro toque/tecla, tudo volta a atualizar de imediato.
 */
export const IDLE_AFTER_MS = 2 * 60 * 1000;

// Eventos que contam como "a pessoa está a usar a app" (sem pointermove, que dispara demasiado).
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll", "focus"];

const ActivityContext = createContext({ idle: false, isIdle: () => false });

export function ActivityProvider({ children }) {
  const [idle, setIdle] = useState(false);
  const idleRef = useRef(false);
  const timer = useRef(null);

  useEffect(() => {
    const goIdle = () => {
      clearTimeout(timer.current);
      if (!idleRef.current) {
        idleRef.current = true;
        setIdle(true);
      }
    };
    const onActivity = () => {
      if (document.visibilityState === "hidden") return goIdle();
      clearTimeout(timer.current);
      timer.current = setTimeout(goIdle, IDLE_AFTER_MS);
      if (idleRef.current) {
        idleRef.current = false;
        setIdle(false);
        // Voltou: atualiza já todos os dados em vez de esperar pelo próximo ciclo.
        mutate(() => true);
      }
    };

    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true, capture: true }));
    document.addEventListener("visibilitychange", onActivity);
    onActivity();
    return () => {
      clearTimeout(timer.current);
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity, { capture: true }));
      document.removeEventListener("visibilitychange", onActivity);
    };
  }, []);

  const isIdle = useCallback(() => idleRef.current, []);
  const value = useMemo(() => ({ idle, isIdle }), [idle, isIdle]);
  // isPaused: enquanto inativo, o SWR não faz pedidos (nem os de atualização periódica).
  const swrConfig = useMemo(() => ({ isPaused: isIdle }), [isIdle]);

  return (
    <ActivityContext.Provider value={value}>
      <SWRConfig value={swrConfig}>{children}</SWRConfig>
    </ActivityContext.Provider>
  );
}

/** { idle, isIdle() } — idle para renderizar, isIdle() para ler dentro de temporizadores. */
export function useActivity() {
  return useContext(ActivityContext);
}
