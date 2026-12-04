// Pure marking rules for GaffersLab assessments (no Deno APIs: also covered by the app's tests).

export const PASS_MARK = 85;
export const QUESTIONS_PER_KIND = 10;

export type QuestionKind = "objective" | "typed";
export type MarkableQuestion = {
  kind: QuestionKind;
  correct_index: number | null;
  accepted_answers: string[];
};

export const normalizeAnswer = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/colour/g, "color")
    .replace(/\bgrey\b/g, "gray")
    .replace(/\s+/g, " ")
    .trim();

const editDistance = (a: string, b: string) => {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = temp;
    }
  }
  return row[b.length];
};

/** A typed answer is right when it matches an accepted answer, allowing small typos and extra words around it. */
export const typedAnswerCorrect = (answer: string, accepted: string[]) => {
  const given = normalizeAnswer(answer);
  if (!given) return false;
  return accepted.some((raw) => {
    const target = normalizeAnswer(raw);
    if (!target) return false;
    if (given === target) return true;
    if (target.length < 3) return given.split(" ").includes(target);
    if (given.includes(target)) return true;
    const allowed = target.length >= 9 ? 2 : target.length >= 5 ? 1 : 0;
    return allowed > 0 && editDistance(given, target) <= allowed;
  });
};

export const markAnswer = (question: MarkableQuestion, answer: unknown) => {
  if (question.kind === "objective") {
    return typeof answer === "number" && question.correct_index !== null && answer === question.correct_index;
  }
  return typeof answer === "string" && typedAnswerCorrect(answer, question.accepted_answers);
};

export const scoreAttempt = (correct: number, total: number) => {
  const score = total > 0 ? Math.round((correct / total) * 100) : 0;
  return { score, passed: total > 0 && score >= PASS_MARK };
};

export const shuffle = <T,>(items: T[], rand: () => number = Math.random) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/**
 * Picks 10 objective + 10 typed questions in a scrambled order.
 * Questions the student has seen least come first, so a retake brings in new ones.
 */
export const pickQuestions = (
  bank: { id: string; kind: QuestionKind }[],
  seenCounts: Record<string, number>,
  rand: () => number = Math.random,
) => {
  const take = (kind: QuestionKind) =>
    shuffle(bank.filter((q) => q.kind === kind), rand)
      .sort((a, b) => (seenCounts[a.id] ?? 0) - (seenCounts[b.id] ?? 0))
      .slice(0, QUESTIONS_PER_KIND)
      .map((q) => q.id);
  return shuffle([...take("objective"), ...take("typed")], rand);
};
