"use client";

import { useState, type ReactNode } from "react";
import { useLongPress } from "@/lib/useLongPress";
import { AdminMenu } from "./AdminMenu";

/** Wraps an element (the logo): holding it for 3 s opens the hidden admin menu. */
export function AdminTrigger({ children, className }: { children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const press = useLongPress(() => setOpen(true));
  return (
    <>
      <div {...press} className={`touch-none ${className ?? ""}`}>
        {children}
      </div>
      <AdminMenu open={open} onClose={() => setOpen(false)} />
    </>
  );
}
