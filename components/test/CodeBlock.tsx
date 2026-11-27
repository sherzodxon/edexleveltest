"use client";

import { useEffect, useState } from "react";
import type { HighlighterCore } from "shiki/core";

// Languages load on demand, so only what the questions use is downloaded.
const LANGS: Record<string, () => Promise<unknown>> = {
  python: () => import("shiki/langs/python.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  java: () => import("shiki/langs/java.mjs"),
  cpp: () => import("shiki/langs/cpp.mjs"),
  c: () => import("shiki/langs/c.mjs"),
  csharp: () => import("shiki/langs/csharp.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  scss: () => import("shiki/langs/scss.mjs"),
  bash: () => import("shiki/langs/bash.mjs"),
  php: () => import("shiki/langs/php.mjs"),
  go: () => import("shiki/langs/go.mjs"),
};
const ALIASES: Record<string, string> = { js: "javascript", ts: "typescript", py: "python", "c++": "cpp", cs: "csharp", sh: "bash" };

let highlighter: Promise<HighlighterCore> | null = null;
function getHighlighter() {
  highlighter ??= Promise.all([import("shiki/core"), import("shiki/engine/javascript")]).then(([core, engine]) =>
    core.createHighlighterCore({
      themes: [import("shiki/themes/github-light.mjs")],
      langs: [],
      engine: engine.createJavaScriptRegexEngine(),
    }),
  );
  return highlighter;
}

async function highlight(code: string, language: string) {
  const lang = ALIASES[language] ?? language;
  const load = LANGS[lang];
  if (!load) return null;
  const hl = await getHighlighter();
  if (!hl.getLoadedLanguages().includes(lang)) {
    await hl.loadLanguage((await load()) as Parameters<HighlighterCore["loadLanguage"]>[0]);
  }
  return hl.codeToHtml(code, { lang, theme: "github-light" });
}

export function CodeBlock({ code, language }: { code: string; language: string }) {
  const [html, setHtml] = useState<{ key: string; value: string } | null>(null);
  const key = `${language}\n${code}`;

  useEffect(() => {
    let live = true;
    highlight(code, language)
      .then((h) => live && h && setHtml({ key, value: h }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [code, language, key]);

  const shell = "code-block overflow-x-auto rounded-2xl bg-sand-50 p-6 font-mono text-lg leading-relaxed ring-1 ring-sand-200";
  return (
    <div dir="ltr" className="relative" style={{ userSelect: "none" }}>
      <span className="absolute top-3 right-4 font-mono text-xs tracking-wider text-sand-400 uppercase">{language}</span>
      {html?.key === key ? (
        <div className={shell} dangerouslySetInnerHTML={{ __html: html.value }} />
      ) : (
        <pre className={shell}>
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
}
