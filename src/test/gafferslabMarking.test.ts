import { describe, expect, it } from "vitest";
import {
  markAnswer,
  pickQuestions,
  scoreAttempt,
  typedAnswerCorrect,
} from "../../supabase/functions/gafferslab-assessment/marking";

describe("GaffersLab assessment rules", () => {
  it("passes at the 85% cut-off and fails below it", () => {
    expect(scoreAttempt(17, 20)).toEqual({ score: 85, passed: true });
    expect(scoreAttempt(16, 20)).toEqual({ score: 80, passed: false });
    expect(scoreAttempt(20, 20)).toEqual({ score: 100, passed: true });
  });

  it("marks objective questions by the chosen option", () => {
    const q = { kind: "objective" as const, correct_index: 2, accepted_answers: [] };
    expect(markAnswer(q, 2)).toBe(true);
    expect(markAnswer(q, 1)).toBe(false);
    expect(markAnswer(q, undefined)).toBe(false);
  });

  it("marks typed answers ignoring case, spelling variants and small typos", () => {
    const accepted = ["colour rendering index"];
    expect(typedAnswerCorrect("Color Rendering Index", accepted)).toBe(true);
    expect(typedAnswerCorrect("It means colour rendering index.", accepted)).toBe(true);
    expect(typedAnswerCorrect("colour rendring index", accepted)).toBe(true);
    expect(typedAnswerCorrect("contrast ratio", accepted)).toBe(false);
    expect(typedAnswerCorrect("", accepted)).toBe(false);
    expect(typedAnswerCorrect("5600K", ["5600"])).toBe(true);
  });

  it("gives 10 objective and 10 typed questions", () => {
    const bank = Array.from({ length: 24 }, (_, i) => ({ id: `q${i}`, kind: (i < 12 ? "objective" : "typed") as "objective" | "typed" }));
    const picked = pickQuestions(bank, {});
    expect(picked).toHaveLength(20);
    expect(picked.filter((id) => Number(id.slice(1)) < 12)).toHaveLength(10);
  });

  it("brings unseen questions into a retake", () => {
    const bank = Array.from({ length: 24 }, (_, i) => ({ id: `q${i}`, kind: (i < 12 ? "objective" : "typed") as "objective" | "typed" }));
    const first = pickQuestions(bank, {});
    const seen = Object.fromEntries(first.map((id) => [id, 1]));
    const retake = pickQuestions(bank, seen);
    const fresh = bank.filter((q) => !first.includes(q.id)).map((q) => q.id);
    expect(fresh).toHaveLength(4);
    for (const id of fresh) expect(retake).toContain(id);
  });
});
