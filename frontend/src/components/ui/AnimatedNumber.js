"use client";

import { animate } from "framer-motion";
import { useEffect, useRef } from "react";
import { formatEuro } from "@/lib/format";

/** Valor em euros que "conta" suavemente até ao novo valor. */
export default function AnimatedEuro({ value = 0, className = "" }) {
  const ref = useRef(null);
  const previous = useRef(value);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const controls = animate(previous.current, value, {
      duration: 0.6,
      ease: "easeOut",
      onUpdate: (v) => {
        node.textContent = formatEuro(v);
      },
    });
    previous.current = value;
    return () => controls.stop();
  }, [value]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {formatEuro(value)}
    </span>
  );
}
