"use client";

import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { AdminTrigger } from "@/components/admin/AdminTrigger";
import { AnimatedLogo } from "@/components/brand/AnimatedLogo";
import { BrandBackdrop } from "@/components/brand/BrandBackdrop";
import { Button } from "@/components/ui/Button";
import { LanguageSwitch } from "@/components/ui/LanguageSwitch";
import { useFlowGuard } from "@/lib/flow";
import { useMessages } from "@/lib/store/locale";

const ease = [0.22, 1, 0.36, 1] as const;
// from: 0.01 instead of 0 keeps the headline an LCP candidate (Chrome skips opacity:0); invisible to the eye.
const rise = (delay: number, from = 0) => ({
  initial: { opacity: from, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.5, ease },
});

export default function WelcomePage() {
  const t = useMessages().welcome;
  const router = useRouter();
  const ok = useFlowGuard("welcome");
  if (!ok) return null;

  return (
    <main className="relative flex h-dvh flex-col overflow-hidden px-5 sm:px-8 pt-[max(env(safe-area-inset-top),2rem)] pb-[max(env(safe-area-inset-bottom),2rem)]">
      <BrandBackdrop />

      <header className="mx-auto flex w-full max-w-6xl justify-end">
        <motion.div {...rise(0.2)}>
          <LanguageSwitch label={t.language} />
        </motion.div>
      </header>

      <section className="flex flex-1 flex-col items-center justify-center text-center">
        <AdminTrigger>
          <AnimatedLogo size={176} />
        </AdminTrigger>

        <motion.p
          {...rise(2.1)}
          className="mt-10 text-sm font-semibold tracking-[0.28em] text-brand-700 uppercase"
        >
          {t.academy}
        </motion.p>
        <motion.h1
          {...rise(2.2, 0.01)}
          className="mt-4 max-w-[18ch] text-4xl leading-[1.08] font-semibold tracking-[-0.025em] text-ink sm:text-5xl md:text-6xl"
        >
          {t.tagline}
        </motion.h1>
        <motion.p
          {...rise(2.3)}
          className="mt-5 max-w-[34ch] text-xl leading-relaxed text-ink-muted"
        >
          {t.subtitle}
        </motion.p>

        <motion.div {...rise(2.45)} className="mt-12 flex w-full justify-center">
          <Button className="w-full max-w-72 sm:min-w-72" onClick={() => router.push("/register")}>
            {t.start}
          </Button>
        </motion.div>
      </section>
    </main>
  );
}
