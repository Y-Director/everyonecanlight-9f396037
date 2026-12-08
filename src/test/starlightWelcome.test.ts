import { describe, expect, it } from "vitest";
import { isStarlightChristmas, shouldWelcomeVisitor } from "@/lib/starlightWelcome";

describe("Starlight visitor welcome", () => {
  it("wears the Christmas hat December 1 through December 31 inclusive", () => {
    expect(isStarlightChristmas(new Date(2026, 10, 30, 23, 59, 59))).toBe(false);
    expect(isStarlightChristmas(new Date(2026, 11, 1, 0, 0, 0))).toBe(true);
    expect(isStarlightChristmas(new Date(2026, 11, 31, 23, 59, 59))).toBe(true);
    expect(isStarlightChristmas(new Date(2027, 0, 1, 0, 0, 0))).toBe(false);
  });

  it("welcomes a visitor once per session, excluding admin pages", () => {
    expect(shouldWelcomeVisitor("/", false)).toBe(true);
    expect(shouldWelcomeVisitor("/learn", false)).toBe(true);
    expect(shouldWelcomeVisitor("/learn", true)).toBe(false);
    expect(shouldWelcomeVisitor("/admin/rentals", false)).toBe(false);
  });
});