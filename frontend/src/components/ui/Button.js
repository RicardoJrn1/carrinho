"use client";

import { motion } from "framer-motion";
import Spinner from "./Spinner";

const VARIANTS = {
  primary: "bg-primary text-on-primary shadow-soft hover:opacity-90",
  accent: "bg-accent-fill text-on-accent shadow-soft hover:opacity-90",
  soft: "bg-subtle text-fg hover:bg-line",
  ghost: "bg-transparent text-fg-2 hover:bg-subtle",
  danger: "bg-danger-soft text-danger hover:opacity-90",
  destructive: "bg-danger text-white hover:opacity-90",
};

const SIZES = {
  sm: "h-9 px-3 text-sm rounded-control gap-1.5",
  md: "h-12 px-5 text-[15px] rounded-control gap-2",
  lg: "h-13 cartoon:h-14 px-6 text-base cartoon:text-lg rounded-control gap-2",
  icon: "h-11 w-11 rounded-control",
};

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  children,
  disabled,
  ...props
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.12 }}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-strong transition-[opacity,background-color] select-none
        disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2
        focus-visible:outline-focus ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? <Spinner className="h-5 w-5" /> : children}
    </motion.button>
  );
}
