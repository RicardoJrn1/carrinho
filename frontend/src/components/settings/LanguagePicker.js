"use client";

import { Check } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { LANGUAGES } from "@/lib/i18n";

/**
 * Escolha do idioma (guardado neste dispositivo).
 * compact: só "PT · BR", para o ecrã de entrar.
 */
export default function LanguagePicker({ compact = false }) {
  const { language, setLanguage } = useLanguage();

  if (compact) {
    return (
      <div className="flex justify-center gap-1" role="radiogroup" aria-label="Idioma">
        {LANGUAGES.map((l) => {
          const selected = language === l.id;
          return (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={l.label}
              title={l.label}
              onClick={() => setLanguage(l.id)}
              className={`h-8 rounded-full px-3 text-xs font-strong transition-colors
                ${selected ? "bg-soft text-fg" : "text-fg-3 hover:text-fg-2"}`}
            >
              {l.short}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Idioma">
      {LANGUAGES.map((l) => {
        const selected = language === l.id;
        return (
          <button
            key={l.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setLanguage(l.id)}
            className={`relative flex items-center gap-2.5 rounded-control border p-3 text-left transition-colors
              ${selected ? "border-focus ring-1 ring-focus" : "border-line hover:border-fg-3"}`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-soft text-xs font-strong">
              {l.short}
            </span>
            <span className="min-w-0 text-[13px] leading-tight font-strong">{l.label}</span>
            {selected && (
              <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-on-primary">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
