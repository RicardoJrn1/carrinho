"use client";

import { Check } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { THEMES } from "@/lib/theme";

/** Pré-visualização de cada tema (cores fixas, independentes do tema ativo). */
const PREVIEW = {
  moderno: { bg: "#f6f6f4", card: "#ffffff", line: "#e4e3df", fg: "#151515", accent: "#1f6e4a", radius: 6 },
  "moderno-escuro": { bg: "#0d0d0e", card: "#161617", line: "#2b2b2e", fg: "#f2f2f0", accent: "#4cc38a", radius: 6 },
  cartoon: { bg: "#fff8f1", card: "#ffffff", line: "#f1e4d8", fg: "#4a3b36", accent: "#f7b9b1", radius: 12 },
};

/** Escolha do tema visual (guardado neste dispositivo). */
export default function ThemePicker() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tema">
      {THEMES.map((t) => {
        const selected = theme === t.id;
        const p = PREVIEW[t.id];
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(t.id)}
            className={`relative rounded-control border p-1.5 text-left transition-colors
              ${selected ? "border-focus ring-1 ring-focus" : "border-line hover:border-fg-3"}`}
          >
            <span
              className="block h-16 overflow-hidden rounded-[8px] p-2"
              style={{ background: p.bg, border: `1px solid ${p.line}` }}
              aria-hidden
            >
              <span
                className="block h-full p-1.5"
                style={{ background: p.card, borderRadius: p.radius, border: `1px solid ${p.line}` }}
              >
                <span className="block h-1.5 w-3/4 rounded-full" style={{ background: p.fg, opacity: 0.85 }} />
                <span className="mt-1.5 block h-1.5 w-1/2 rounded-full" style={{ background: p.fg, opacity: 0.3 }} />
                <span className="mt-2 block h-2.5 w-2/3" style={{ background: p.accent, borderRadius: p.radius / 2 }} />
              </span>
            </span>
            <span className="mt-1.5 block px-0.5 text-[13px] leading-tight font-strong">{t.label}</span>
            <span className="block px-0.5 pb-0.5 text-[11px] leading-tight text-fg-3">{t.description}</span>
            {selected && (
              <span className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-on-primary">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
