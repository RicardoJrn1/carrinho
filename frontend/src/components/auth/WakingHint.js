"use client";

import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";

const SHOW_AFTER_MS = 3000;

/**
 * Enquanto o login demora (servidor grátis a acordar), explica a espera
 * em vez de deixar só o botão a rodar.
 */
export default function WakingHint({ active }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!active) {
      setShow(false);
      return;
    }
    const id = setTimeout(() => setShow(true), SHOW_AFTER_MS);
    return () => clearTimeout(id);
  }, [active]);

  if (!show) return null;
  return (
    <p role="status" className="text-center text-sm text-fg-3">
      {t("A acordar o servidor… pode demorar até um minuto.")}
    </p>
  );
}
