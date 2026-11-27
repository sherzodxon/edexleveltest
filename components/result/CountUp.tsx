"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

export function CountUp({ to, delay = 0, duration = 1.2, format = (n: number) => String(Math.round(n)) }: {
  to: number;
  delay?: number;
  duration?: number;
  format?: (n: number) => string;
}) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) return;
    const c = animate(0, to, { delay, duration, ease: [0.22, 1, 0.36, 1], onUpdate: setV });
    return () => c.stop();
  }, [to, delay, duration, reduce]);
  return <>{format(reduce ? to : v)}</>;
}
