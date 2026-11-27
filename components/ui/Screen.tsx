"use client";

import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { BrandBackdrop } from "@/components/brand/BrandBackdrop";
import { AdminTrigger } from "@/components/admin/AdminTrigger";
import { LogoMark } from "@/components/brand/LogoMark";

type Props = {
  children: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  right?: ReactNode;
  className?: string;
  /** Holding the logo for 3 s opens the hidden admin menu. */
  adminLogo?: boolean;
};

/** Full-height tablet screen with the brand header. */
export function Screen({ children, onBack, backLabel, right, className = "", adminLogo }: Props) {
  const logo = (
    <div className="flex items-center gap-3">
      <LogoMark size={30} />
      <span className="text-lg font-semibold tracking-tight">EdEx Academy</span>
    </div>
  );
  return (
    <main className="relative flex h-dvh flex-col overflow-hidden print:h-auto print:overflow-visible">
      <BrandBackdrop />
      <header className="shrink-0 px-5 sm:px-8 pt-[max(env(safe-area-inset-top),1rem)] print:hidden">
        <div className="mx-auto flex min-h-20 w-full max-w-6xl items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {onBack ? (
            <button
              onClick={onBack}
              className="-ml-3 flex min-h-14 items-center gap-1 rounded-2xl pr-4 pl-2 text-lg font-medium text-ink-soft active:bg-sand-100"
            >
              <ChevronLeft className="size-6" strokeWidth={1.75} />
              {backLabel}
            </button>
          ) : adminLogo ? (
            <AdminTrigger className="flex min-h-14 items-center">{logo}</AdminTrigger>
          ) : (
            logo
          )}
        </div>
        {right}
        </div>
      </header>
      <div className={`min-h-0 flex-1 overflow-y-auto px-5 sm:px-8 print:overflow-visible print:p-0 pb-[max(env(safe-area-inset-bottom),2rem)] ${className}`}>
        {children}
      </div>
    </main>
  );
}

export function StepLabel({ children }: { children: ReactNode }) {
  return <span className="text-base font-medium text-sand-500">{children}</span>;
}
