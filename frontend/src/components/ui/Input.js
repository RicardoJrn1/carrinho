"use client";

import { Eye, EyeOff } from "lucide-react";
import { forwardRef, useId, useState } from "react";

/**
 * Campo de texto com rótulo, dica e erro.
 * Com type="password" aparece um botão de olho para mostrar/esconder a senha.
 */
const Input = forwardRef(function Input({ label, hint, error, className = "", prefix, ...props }, ref) {
  const id = useId();
  const isPassword = props.type === "password";
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-strong text-fg-2">
          {label}
        </label>
      )}
      <div
        className={`flex items-center rounded-control border cartoon:border-2 bg-surface transition-colors
          focus-within:border-focus moderno:focus-within:ring-2 moderno:focus-within:ring-focus/10
          ${error ? "border-danger" : "border-line"}`}
      >
        {prefix && <span className="pl-4 font-strong text-fg-3">{prefix}</span>}
        <input
          ref={ref}
          id={id}
          className="h-12 w-full min-w-0 bg-transparent px-4 text-base font-meta text-fg outline-none placeholder:font-normal placeholder:text-fg-3"
          {...props}
          type={isPassword && showPassword ? "text" : props.type}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Esconder senha" : "Mostrar senha"}
            aria-pressed={showPassword}
            title={showPassword ? "Esconder senha" : "Mostrar senha"}
            className="mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-fg-3 transition-colors hover:bg-soft hover:text-fg"
          >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
      {(error || hint) && (
        <p className={`mt-1.5 text-sm ${error ? "font-meta text-danger" : "text-fg-3"}`}>{error || hint}</p>
      )}
    </div>
  );
});

export default Input;
