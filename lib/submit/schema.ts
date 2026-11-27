import { z } from "zod";

/** What the tablet sends to /api/submit. Kept small: the server re-derives the band from subjects.json. */
export const SubmitSchema = z.object({
  id: z.string().min(1).max(80),
  candidate: z.object({
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().regex(/^\+998\d{9}$/),
    age: z.number().int().min(7).max(99).optional(),
  }),
  subjectId: z.string().regex(/^[a-z0-9-]+$/).max(40),
  correct: z.number().int().min(0),
  total: z.number().int().positive().max(500),
  bandCode: z.string().min(1).max(20),
  durationSec: z.number().int().min(0).max(24 * 3600),
  finishedAt: z.number().int().positive(),
  byTopic: z
    .array(z.object({ topic: z.string().min(1).max(80), correct: z.number().int().min(0), total: z.number().int().positive() }))
    .max(50)
    .default([]),
});
export type SubmitPayload = z.input<typeof SubmitSchema>;
