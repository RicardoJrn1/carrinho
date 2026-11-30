"use client";

import { forwardRef, useId } from "react";

const Input = forwardRef(function Input({ label, hint, error, className = "", prefix, ...props }, ref) {
  const id = useId();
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
        />
      </div>
      {(error || hint) && (
        <p className={`mt-1.5 text-sm ${error ? "font-meta text-danger" : "text-fg-3"}`}>{error || hint}</p>
      )}
    </div>
  );
});

export default Input;
