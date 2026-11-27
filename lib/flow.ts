"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "@/lib/store/session";

export type Screen = "welcome" | "register" | "subjects" | "intro" | "test" | "result";

/**
 * Where this screen should send the user instead, or null if it may render.
 * One running test or one finished result pins the tablet to that screen.
 */
function redirectFor(screen: Screen, s: ReturnType<typeof useSession.getState>, subjectId?: string): string | null {
  if (s.result) return screen === "result" ? null : "/result";
  if (s.test) return screen === "test" && subjectId === s.test.subject.id ? null : `/test/${s.test.subject.id}`;
  switch (screen) {
    case "welcome":
    case "register":
      return null;
    case "subjects":
      return s.candidate ? null : "/register";
    case "intro":
      return s.candidate ? null : "/register";
    case "test":
      return s.candidate ? `/intro/${subjectId}` : "/register";
    case "result":
      return "/";
  }
}

/** Returns true when the screen may render; otherwise replaces the route. */
export function useFlowGuard(screen: Screen, subjectId?: string) {
  const router = useRouter();
  const target = useSession((s) => redirectFor(screen, s, subjectId));
  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);
  return target === null;
}
