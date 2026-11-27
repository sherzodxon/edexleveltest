import subjectsJson from "@/data/subjects.json";
import arabic from "@/data/questions/arabic.json";
import computerLiteracy from "@/data/questions/computer-literacy.json";
import cybersecurity from "@/data/questions/cybersecurity.json";
import english from "@/data/questions/english.json";
import german from "@/data/questions/german.json";
import math from "@/data/questions/math.json";
import programming from "@/data/questions/programming.json";
import russian from "@/data/questions/russian.json";
import uzbek from "@/data/questions/uzbek.json";
import { QuestionBankSchema, SubjectsFileSchema, type QuestionBank, type Subject } from "./schema";

// Static JSON today; swap these two functions for DB queries when the backend lands.
// Content is fully checked by `npm run validate` before every build; parse here only types it.

const banks: Record<string, unknown> = {
  english,
  russian,
  german,
  arabic,
  uzbek,
  math,
  programming,
  cybersecurity,
  "computer-literacy": computerLiteracy,
};

const subjects = SubjectsFileSchema.parse(subjectsJson);
const parsedBanks = new Map<string, QuestionBank>();

export function getSubjects(): Subject[] {
  return subjects;
}

export function getSubject(id: string): Subject | undefined {
  return subjects.find((s) => s.id === id);
}

export function getQuestionBank(subjectId: string): QuestionBank | undefined {
  const raw = banks[subjectId];
  if (raw === undefined) return undefined;
  let bank = parsedBanks.get(subjectId);
  if (!bank) {
    bank = QuestionBankSchema.parse(raw);
    parsedBanks.set(subjectId, bank);
  }
  return bank;
}

export * from "./schema";
