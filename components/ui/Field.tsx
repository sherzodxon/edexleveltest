"use client";

import type { InputHTMLAttributes, ReactNode } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: ReactNode;
  error?: string | null;
};

export function Field({ label, hint, error, id, className = "", ...rest }: Props) {
  const inputId = id ?? rest.name;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="flex items-baseline gap-2 text-lg font-medium text-ink-soft">
        {label}
        {hint && <span className="text-base font-normal text-sand-500">{hint}</span>}
      </label>
      <input
        id={inputId}
        aria-invalid={!!error}
        aria-describedby={error ? `${inputId}-err` : undefined}
        className={`min-h-16 rounded-2xl bg-white px-5 text-xl text-ink ring-1 ring-sand-200 transition-shadow duration-200 outline-none placeholder:text-sand-400 focus:ring-2 focus:ring-brand-500 aria-invalid:ring-alert-500/60 ${className}`}
        {...rest}
      />
      <p id={`${inputId}-err`} className="min-h-6 text-base text-alert-600" aria-live="polite">
        {error}
      </p>
    </div>
  );
}
