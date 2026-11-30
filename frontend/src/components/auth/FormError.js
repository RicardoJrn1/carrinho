"use client";

import { AnimatePresence, motion } from "framer-motion";

export default function FormError({ message }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          role="alert"
          className="rounded-control bg-danger-soft px-3 py-2 text-sm font-strong text-danger"
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
