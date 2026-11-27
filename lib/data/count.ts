import { getQuestionBank } from "./index";
import type { Subject } from "./schema";

/** Questions a candidate actually gets: questionCount, or the whole pool if smaller. */
export const servedCount = (s: Subject) => Math.min(s.questionCount, getQuestionBank(s.id)?.questions.length ?? 0);
