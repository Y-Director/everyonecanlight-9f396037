import { describe, expect, it } from "vitest";
import { canGuestWatch, recordGuestView, type GuestView } from "@/lib/studioAccess";

const HOUR = 60 * 60 * 1000;
const now = 1_800_000_000_000;

describe("ECL Studio signed-out viewing limit", () => {
  it("lets a visitor watch 3 different contents, then asks for sign-in on the 4th", () => {
    let views: GuestView[] = [];
    for (const slug of ["a", "b", "c"]) {
      expect(canGuestWatch(views, slug, now)).toBe(true);
      views = recordGuestView(views, slug, now);
    }
    expect(canGuestWatch(views, "d", now)).toBe(false);
  });

  it("does not count re-watching the same content", () => {
    let views: GuestView[] = [];
    for (const slug of ["a", "b", "c", "a", "c"]) views = recordGuestView(views, slug, now);
    expect(views).toHaveLength(3);
    expect(canGuestWatch(views, "b", now)).toBe(true);
  });

  it("frees up again once 24 hours have passed", () => {
    const views: GuestView[] = ["a", "b", "c"].map((slug) => ({ slug, at: now }));
    expect(canGuestWatch(views, "d", now + 23 * HOUR)).toBe(false);
    expect(canGuestWatch(views, "d", now + 24 * HOUR)).toBe(true);
  });
});
