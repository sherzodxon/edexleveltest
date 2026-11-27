"use client";

import { motion, type HTMLMotionProps } from "motion/react";

type Props = HTMLMotionProps<"button"> & { variant?: "primary" | "ghost" };

const styles = {
  primary:
    "bg-brand-600 text-white shadow-[0_10px_30px_-12px_rgba(51,117,0,0.6)] active:bg-brand-700 disabled:bg-sand-300 disabled:shadow-none",
  ghost: "bg-white text-ink ring-1 ring-sand-200 active:bg-sand-100",
} as const;

export function Button({ variant = "primary", className = "", ...rest }: Props) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.12 }}
      className={`inline-flex min-h-16 items-center justify-center gap-3 rounded-2xl px-10 text-xl font-bold tracking-tight transition-colors duration-200 ${styles[variant]} ${className}`}
      {...rest}
    />
  );
}
