import { z } from "zod";

// Shapes mirror the future Prisma models: Subject 1—n Band, Subject 1—n Question, Question n—1 Passage.

export const LocalizedSchema = z.object({ uz: z.string().min(1), ru: z.string().min(1) });
export type Localized = z.infer<typeof LocalizedSchema>;

export const BandSchema = z.object({
  code: z.string().min(1),
  /** Plain string for international labels ("Intermediate"), localized object otherwise. */
  label: z.union([z.string().min(1), LocalizedSchema]),
  /** Lower bound in percent, inclusive. A band covers [min, next.min). */
  min: z.number().min(0).max(100),
});
export type Band = z.infer<typeof BandSchema>;

export const SubjectSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    name: LocalizedSchema.extend({ native: z.string().min(1).optional() }),
    mode: z.enum(["LANGUAGE", "TECH"]),
    dir: z.enum(["ltr", "rtl"]),
    group: z.enum(["languages", "technical"]),
    questionCount: z.number().int().positive(),
    timeMin: z.number().int().positive(),
    bands: z.array(BandSchema).min(1),
  })
  .superRefine((s, ctx) => {
    if (s.bands[0]?.min !== 0) {
      ctx.addIssue({ code: "custom", path: ["bands", 0, "min"], message: "first band must start at 0" });
    }
    s.bands.forEach((b, i) => {
      if (i > 0 && b.min <= s.bands[i - 1].min) {
        ctx.addIssue({ code: "custom", path: ["bands", i, "min"], message: "band min must strictly increase" });
      }
    });
    const codes = s.bands.map((b) => b.code);
    if (new Set(codes).size !== codes.length) {
      ctx.addIssue({ code: "custom", path: ["bands"], message: "band codes must be unique" });
    }
  });
export type Subject = z.infer<typeof SubjectSchema>;

export const SubjectsFileSchema = z.array(SubjectSchema).min(1);

const base = {
  id: z.string().min(1),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  topic: z.string().min(1).nullable().optional(),
  /** May contain LaTeX between $...$ in any type; rendered with KaTeX. */
  text: z.string().min(1),
  options: z.array(z.string().min(1)).min(2),
  /** Index into options as written in the file (before shuffling). */
  answer: z.number().int().min(0),
};

export const QuestionSchema = z
  .discriminatedUnion("type", [
    z.object({ ...base, type: z.literal("single") }),
    z.object({ ...base, type: z.literal("math") }),
    z.object({ ...base, type: z.literal("code"), code: z.string().min(1), language: z.string().min(1) }),
    z.object({ ...base, type: z.literal("image"), image: z.string().startsWith("/questions/") }),
    z.object({ ...base, type: z.literal("reading"), passageId: z.string().min(1) }),
    z.object({ ...base, type: z.literal("audio"), audio: z.string().startsWith("/questions/") }),
  ])
  .superRefine((q, ctx) => {
    if (q.answer >= q.options.length) {
      ctx.addIssue({
        code: "custom",
        path: ["answer"],
        message: `answer ${q.answer} out of range (options: ${q.options.length})`,
      });
    }
    if (new Set(q.options).size !== q.options.length) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "duplicate options" });
    }
  });
export type Question = z.infer<typeof QuestionSchema>;
export type QuestionType = Question["type"];

export const PassageSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).optional(),
  text: z.string().min(1),
});
export type Passage = z.infer<typeof PassageSchema>;

export const QuestionBankSchema = z.object({
  passages: z.array(PassageSchema).default([]),
  questions: z.array(QuestionSchema).min(1),
});
export type QuestionBank = z.infer<typeof QuestionBankSchema>;
