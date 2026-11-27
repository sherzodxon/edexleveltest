"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

/** Bottom sheet (variant="sheet") or centered dialog (variant="dialog"). */
export function Overlay({
  open,
  onClose,
  children,
  variant = "sheet",
  label,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  variant?: "sheet" | "dialog";
  label: string;
  wide?: boolean;
}) {
  const sheet = variant === "sheet";
  return (
    <AnimatePresence>
      {open && (
        <div className={`fixed inset-0 z-50 flex ${sheet ? "items-end" : "items-center justify-center p-8"}`}>
          <motion.div
            className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal
            aria-label={label}
            className={
              sheet
                ? "relative max-h-[80dvh] w-full overflow-y-auto rounded-t-[2rem] bg-sand-50 px-8 pt-3 pb-[max(env(safe-area-inset-bottom),2rem)] shadow-2xl"
                : `relative w-full ${wide ? "max-w-2xl" : "max-w-lg"} rounded-[2rem] bg-white p-8 shadow-2xl`
            }
            initial={sheet ? { y: "100%" } : { opacity: 0, y: 12, scale: 0.98 }}
            animate={sheet ? { y: 0 } : { opacity: 1, y: 0, scale: 1 }}
            exit={sheet ? { y: "100%" } : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: sheet ? 0.38 : 0.25, ease }}
          >
            {sheet && <div className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-sand-300" />}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
