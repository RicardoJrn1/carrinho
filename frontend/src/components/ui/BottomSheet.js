"use client";

import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { useEffect, useRef } from "react";

/** Painéis abertos, do mais antigo ao mais recente: o Esc fecha só o de cima. */
const openSheets = [];

/**
 * Painel que sobe do fundo do ecrã (padrão mobile).
 * Fecha ao tocar fora, com Esc, ou arrastando para baixo pela "pega".
 * Pode abrir-se um painel por cima de outro (ex.: aviso de repetido sobre o catálogo).
 */
export default function BottomSheet({ open, onClose, title, children }) {
  const drag = useDragControls();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const sheet = {};
    openSheets.push(sheet);
    const onKey = (e) => {
      if (e.key === "Escape" && openSheets.at(-1) === sheet) onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      openSheets.splice(openSheets.indexOf(sheet), 1);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="relative w-full max-w-lg rounded-t-sheet bg-surface shadow-lift pb-safe max-h-[92dvh] flex flex-col"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose();
            }}
          >
            <div
              className="flex cursor-grab touch-none justify-center pt-3 pb-2 active:cursor-grabbing"
              onPointerDown={(e) => drag.start(e)}
            >
              <span className="h-1.5 w-12 rounded-full bg-line" />
            </div>
            {title && <h2 className="px-6 pb-3 heading text-xl">{title}</h2>}
            <div className="overflow-y-auto px-6 pb-4">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
