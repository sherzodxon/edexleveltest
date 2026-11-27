/**
 * Content validator for data/. Run: npm run validate (also runs before every build).
 * Errors exit 1 and stop the build; warnings are printed only.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ZodError } from "zod";
import {
  PassageSchema,
  QuestionBankSchema,
  QuestionSchema,
  SubjectSchema,
  SubjectsFileSchema,
  type Subject,
} from "../lib/data/schema";

const root = join(__dirname, "..");
const dataDir = join(root, "data");
const qDir = join(dataDir, "questions");
const errors: string[] = [];
const warnings: string[] = [];

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    errors.push(`${rel(path)}: invalid JSON (${(e as Error).message})`);
    return undefined;
  }
}

function rel(path: string) {
  return path.slice(root.length + 1);
}

function zodIssues(file: string, err: ZodError) {
  for (const i of err.issues) errors.push(`${file} → ${i.path.join(".") || "(root)"}: ${i.message}`);
}

function dupes(values: string[]): string[] {
  const seen = new Set<string>();
  return [...new Set(values.filter((v) => seen.has(v) || !seen.add(v)))];
}

// --- subjects.json ---
const subjectsPath = join(dataDir, "subjects.json");
const rawSubjects = readJson(subjectsPath);
const subjects: Subject[] = [];
if (!Array.isArray(rawSubjects) || rawSubjects.length === 0) {
  zodIssues("data/subjects.json", SubjectsFileSchema.safeParse(rawSubjects).error!);
} else {
  // Per subject, so one broken entry still lets the rest (and their banks) be checked.
  rawSubjects.forEach((raw, i) => {
    const res = SubjectSchema.safeParse(raw);
    if (res.success) subjects.push(res.data);
    else zodIssues(`data/subjects.json [${i}]`, res.error);
  });
}

for (const id of dupes(subjects.map((s) => s.id))) errors.push(`data/subjects.json: duplicate subject id "${id}"`);

// --- question banks ---
const files = existsSync(qDir) ? readdirSync(qDir).filter((f) => f.endsWith(".json")) : [];
const allQuestionIds: string[] = [];

for (const f of files) {
  if (!subjects.some((s) => `${s.id}.json` === f)) warnings.push(`data/questions/${f}: no subject with id "${f.replace(/\.json$/, "")}"`);
}

for (const s of subjects.filter((s, i) => subjects.findIndex((x) => x.id === s.id) === i)) {
  const file = `data/questions/${s.id}.json`;
  const path = join(root, file);
  if (!existsSync(path)) {
    errors.push(`${file}: missing (subject "${s.id}")`);
    continue;
  }
  const raw = readJson(path);
  const shape = QuestionBankSchema.safeParse(raw);
  if (!shape.success) zodIssues(file, shape.error);
  const rawBank = (raw ?? {}) as { passages?: unknown; questions?: unknown };
  const rawQuestions = Array.isArray(rawBank.questions) ? rawBank.questions : [];
  // Valid entries still get the cross-checks below even if siblings failed.
  const passages = (Array.isArray(rawBank.passages) ? rawBank.passages : []).flatMap((p) => {
    const r = PassageSchema.safeParse(p);
    return r.success ? [r.data] : [];
  });
  const questions = rawQuestions.flatMap((q) => {
    const r = QuestionSchema.safeParse(q);
    return r.success ? [r.data] : [];
  });
  const rawIds = rawQuestions.flatMap((q) => (typeof q?.id === "string" ? [q.id as string] : []));

  for (const id of dupes(rawIds)) errors.push(`${file}: duplicate question id "${id}"`);
  for (const id of dupes(passages.map((p) => p.id))) errors.push(`${file}: duplicate passage id "${id}"`);
  allQuestionIds.push(...new Set(rawIds));

  const passageIds = new Set(passages.map((p) => p.id));
  const usedPassages = new Set<string>();
  for (const q of questions) {
    if (q.type === "reading") {
      if (!passageIds.has(q.passageId)) errors.push(`${file} → ${q.id}: passageId "${q.passageId}" not found in passages`);
      usedPassages.add(q.passageId);
    }
    // Excel absolute references ($D$1, $A1) are not LaTeX; drop them before looking for $…$.
    const latexLike = (t: string) => /\$[^$\n]+\$/.test(t.replace(/\$?[A-Z]{1,3}\$\d+/g, ""));
    if (q.type !== "math" && [q.text, ...q.options].some(latexLike)) {
      warnings.push(`${file} → ${q.id}: "$…$" is shown literally; LaTeX renders only in type "math"`);
    }
    const asset = q.type === "image" ? q.image : q.type === "audio" ? q.audio : null;
    if (asset && !existsSync(join(root, "public", asset))) errors.push(`${file} → ${q.id}: file public${asset} not found`);
  }
  for (const p of passages) if (!usedPassages.has(p.id)) warnings.push(`${file}: passage "${p.id}" has no questions`);

  if (questions.length < s.questionCount) {
    warnings.push(`${file}: pool has ${questions.length} questions, questionCount is ${s.questionCount} (all will be used)`);
  }
  const samples = questions.filter((q) => q.id.startsWith("sample-")).length;
  if (samples) warnings.push(`${file}: ${samples} sample question(s) still present`);
}

for (const id of dupes(allQuestionIds)) errors.push(`duplicate question id "${id}" across files`);

// --- report ---
for (const w of warnings) console.warn(`  warn  ${w}`);
for (const e of errors) console.error(`  ERROR ${e}`);
console.log(`\n${subjects.length} subjects, ${allQuestionIds.length} questions · ${errors.length} error(s), ${warnings.length} warning(s)`);
if (errors.length) process.exit(1);
