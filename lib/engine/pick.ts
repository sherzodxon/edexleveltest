import type { Question, QuestionBank } from "@/lib/data/schema";
import { shuffle, type Rng } from "./random";
import type { PickedTest, TestQuestion } from "./types";

/** Questions without `difficulty` sort as medium when others in the test have one. */
const DEFAULT_DIFFICULTY = 2;

type Unit = Question[];

/**
 * Picks `count` questions at random (all of them if the pool is smaller).
 * Reading questions travel with their passage as one unit and stay adjacent.
 * If any picked question has `difficulty`, units go easy -> hard; otherwise order stays random.
 * Options are shuffled per question and `answer` is remapped.
 */
export function pickQuestions(bank: QuestionBank, count: number, rng: Rng = Math.random): PickedTest {
  const units = shuffle(toUnits(bank.questions), rng);
  const target = Math.min(count, bank.questions.length);

  const chosen: Unit[] = [];
  const skipped: Unit[] = [];
  let size = 0;
  for (const unit of units) {
    if (size + unit.length <= target) {
      chosen.push(unit);
      size += unit.length;
    } else {
      skipped.push(unit);
    }
  }
  // Passage groups too big for the gap: take a random part of one so the count is exact.
  for (const unit of skipped) {
    if (size >= target) break;
    const part = shuffle(unit, rng).slice(0, target - size);
    chosen.push(part);
    size += part.length;
  }

  const ordered = bank.questions.some((q) => q.difficulty !== undefined)
    ? sortByDifficulty(chosen)
    : chosen;

  const questions = ordered.flat().map((q) => shuffleOptions(q, rng));
  const passageIds = new Set(questions.flatMap((q) => (q.type === "reading" ? [q.passageId] : [])));
  return { questions, passages: bank.passages.filter((p) => passageIds.has(p.id)) };
}

function toUnits(questions: Question[]): Unit[] {
  const groups = new Map<string, Question[]>();
  const units: Unit[] = [];
  for (const q of questions) {
    if (q.type !== "reading") {
      units.push([q]);
      continue;
    }
    const group = groups.get(q.passageId);
    if (group) group.push(q);
    else {
      const g = [q];
      groups.set(q.passageId, g);
      units.push(g);
    }
  }
  return units;
}

const level = (q: Question) => q.difficulty ?? DEFAULT_DIFFICULTY;

function sortByDifficulty(units: Unit[]): Unit[] {
  const mean = (u: Unit) => u.reduce((s, q) => s + level(q), 0) / u.length;
  // Array.prototype.sort is stable, so ties keep their random order.
  return units
    .map((u) => [...u].sort((a, b) => level(a) - level(b)))
    .sort((a, b) => mean(a) - mean(b));
}

export function shuffleOptions(q: Question, rng: Rng): TestQuestion {
  const optionOrder = shuffle(
    q.options.map((_, i) => i),
    rng,
  );
  return {
    ...q,
    options: optionOrder.map((i) => q.options[i]),
    answer: optionOrder.indexOf(q.answer),
    optionOrder,
  };
}
