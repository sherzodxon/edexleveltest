"use client";

import { useRef, type PointerEvent } from "react";

/** Fires after holding still for `ms`. Moving > 12px or lifting cancels. */
export function useLongPress(onTrigger: () => void, ms = 3000) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    origin.current = null;
  };

  return {
    onPointerDown: (e: PointerEvent) => {
      cancel();
      origin.current = { x: e.clientX, y: e.clientY };
      timer.current = setTimeout(() => {
        cancel();
        onTrigger();
      }, ms);
    },
    onPointerMove: (e: PointerEvent) => {
      const o = origin.current;
      if (o && Math.hypot(e.clientX - o.x, e.clientY - o.y) > 12) cancel();
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    // iOS/Android long-press would otherwise open a callout or context menu.
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  };
}
