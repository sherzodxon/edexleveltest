"use client";

import katex from "katex";
import "katex/dist/katex.min.css";
import { Fragment, useMemo } from "react";

// **…** marks the word a question points at. $…$ is LaTeX (KaTeX), but only when `math`
// is set (type "math"): elsewhere "$" is literal, e.g. Excel's =B2*$D$1. Newlines are kept.
const TOKEN_MATH = /(\$[^$\n]+\$|\*\*[^*\n]+\*\*)/g;
const TOKEN_PLAIN = /(\*\*[^*\n]+\*\*)/g;

export function RichText({ text, className, math = false }: { text: string; className?: string; math?: boolean }) {
  const parts = useMemo(() => text.split(math ? TOKEN_MATH : TOKEN_PLAIN).filter(Boolean), [text, math]);
  return (
    <span className={`whitespace-pre-line ${className ?? ""}`}>
      {parts.map((p, i) => {
        if (math && p.startsWith("$") && p.endsWith("$") && p.length > 2) {
          const html = katex.renderToString(p.slice(1, -1), { throwOnError: false, output: "html" });
          // dir=ltr keeps formulas readable inside RTL questions.
          return <span key={i} dir="ltr" className="inline-block" dangerouslySetInnerHTML={{ __html: html }} />;
        }
        if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
          return (
            <mark key={i} className="rounded-sm bg-transparent font-semibold text-ink underline decoration-brand-500 decoration-2 underline-offset-[6px]">
              {p.slice(2, -2)}
            </mark>
          );
        }
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </span>
  );
}
