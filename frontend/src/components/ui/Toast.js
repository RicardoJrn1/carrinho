"use client";

import { AnimatePresence, motion } from "framer-motion";
import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(() => {});

/**
 * toast("Mensagem") · toast("Erro", "error")
 * toast("Item apagado", "success", { action: { label: "Desfazer", onClick } }) — com botão (fica mais tempo).
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const toast = useCallback(
    (message, tone = "success", { action, duration } = {}) => {
      const id = nextId.current++;
      setToasts((t) => [...t, { id, message, tone, action }]);
      setTimeout(() => dismiss(id), duration ?? (action ? 6000 : 3200));
      return id;
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className={`pointer-events-auto flex max-w-sm items-center gap-3 rounded-control px-4 py-3 text-sm font-strong shadow-lift
                ${t.tone === "error" ? "bg-danger-soft text-danger" : "bg-primary text-on-primary cartoon:bg-accent-fill cartoon:text-on-accent"}`}
            >
              <span>{t.message}</span>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    dismiss(t.id);
                    t.action.onClick();
                  }}
                  className="-my-1 shrink-0 rounded-full border border-current/30 px-3 py-1 text-xs font-strong"
                >
                  {t.action.label}
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
