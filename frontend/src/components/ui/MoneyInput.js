"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import Input from "./Input";

const MAX_DIGITS = 7; // até 99 999,99 €

/**
 * Campo de valor em euros com "máscara de moeda" (como numa caixa registadora):
 * escrevem-se só algarismos e os cêntimos preenchem-se da direita.
 *   1 → 0,01   12 → 0,12   129 → 1,29   (apagar: 1,29 → 0,12)
 *
 * value / onChange trabalham em CÊNTIMOS (número inteiro) ou null quando está vazio.
 */
const MoneyInput = forwardRef(function MoneyInput({ value, onChange, ...props }, ref) {
  const inputRef = useRef(null);
  useImperativeHandle(ref, () => inputRef.current);

  const display = value == null ? "" : formatCents(value);

  const keepCaretAtEnd = () => {
    const el = inputRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      const end = el.value.length;
      el.setSelectionRange(end, end);
    });
  };

  const handleChange = (e) => {
    const digits = e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, MAX_DIGITS);
    onChange(digits === "" ? null : Number(digits));
    keepCaretAtEnd();
  };

  return (
    <Input
      ref={inputRef}
      prefix="€"
      inputMode="numeric"
      autoComplete="off"
      placeholder="0,00"
      value={display}
      onChange={handleChange}
      onFocus={keepCaretAtEnd}
      onClick={keepCaretAtEnd}
      {...props}
    />
  );
});

export default MoneyInput;

/** 129 → "1,29" */
function formatCents(cents) {
  return (cents / 100).toLocaleString("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** 1.29 → 129 (evita erros de vírgula flutuante) */
export function toCents(euros) {
  return euros == null ? null : Math.round(Number(euros) * 100);
}
