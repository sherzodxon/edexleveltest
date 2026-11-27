"use client";

import { motion, useReducedMotion } from "motion/react";
import { BOOK, LOGO_VIEWBOX, SHIELD_BODY, SHIELD_OUTLINE, STAR } from "./paths";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Welcome-screen logo: white shield on a brand tile.
 * Outline draws in, body settles, book rises, star brightens once.
 */
export function AnimatedLogo({ size = 168 }: { size?: number }) {
  const reduce = useReducedMotion();
  // Reduced motion: render the final frame immediately.
  const t = (delay: number, duration: number) =>
    reduce ? { duration: 0 } : { delay, duration, ease };

  return (
    <motion.div
      className="relative grid place-items-center rounded-[28%] bg-brand-500 shadow-[0_24px_60px_-24px_rgba(51,117,0,0.55)]"
      style={{ width: size, height: size }}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={t(0, 0.5)}
    >
      <svg
        viewBox={LOGO_VIEWBOX}
        width={size * 0.56}
        height={(size * 0.56 * 426) / 360}
        role="img"
        aria-label="EdEx Academy"
        overflow="visible"
      >
        <defs>
          <filter id="star-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        <motion.path
          d={SHIELD_OUTLINE}
          fill="none"
          stroke="#fff"
          strokeWidth={6}
          strokeLinejoin="round"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={t(0.25, 1.2)}
        />
        <motion.path
          d={SHIELD_BODY}
          fill="#fff"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={t(1.05, 0.55)}
        />
        <motion.path
          d={BOOK}
          fill="var(--color-brand-500)"
          stroke="var(--color-brand-500)"
          strokeWidth={8}
          strokeLinejoin="round"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={t(1.45, 0.6)}
        />
        {/* One soft bloom behind the star, then it fades away. */}
        {!reduce && (
          <motion.path
            d={STAR}
            fill="var(--color-brand-300)"
            filter="url(#star-glow)"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.9, 0] }}
            transition={{ delay: 1.8, duration: 1.6, ease: "easeInOut" }}
          />
        )}
        <motion.path
          d={STAR}
          fill="var(--color-brand-500)"
          stroke="var(--color-brand-500)"
          strokeWidth={8}
          strokeLinejoin="round"
          style={{ transformOrigin: "320px 268px", transformBox: "view-box" }}
          initial={{ opacity: 0, scale: 0.82 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={t(1.8, 0.8)}
        />
      </svg>
    </motion.div>
  );
}
