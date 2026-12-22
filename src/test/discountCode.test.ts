import { describe, expect, it } from "vitest";
import {
  discountAmount,
  normaliseDiscountCode,
  resolveDiscount,
  totalAfterDiscount,
} from "../../supabase/functions/_shared/discount";
import { discountAmount as browserDiscountAmount } from "@/lib/rentalDiscount";

// Minimal stand-in for the two lookups resolveDiscount makes.
const fakeDb = (row: unknown, priorUses = 0) => ({
  from: (table: string) => {
    const chain: Record<string, unknown> = {};
    for (const m of ["select", "eq", "ilike"]) chain[m] = () => chain;
    chain.maybeSingle = async () => ({ data: row, error: null });
    chain.then = (resolve: (v: unknown) => void) =>
      resolve(table === "rental_reservations" ? { count: priorUses, error: null } : { data: row, error: null });
    return chain;
  },
});

const AYOBAMI = { code: "AYOBAMI-10", percent: 10, active: true, once_per_customer: false };

describe("Discount codes", () => {
  it("takes 10% off a rental", () => {
    expect(discountAmount(50000, 10)).toBe(5000);
    expect(totalAfterDiscount(50000, discountAmount(50000, 10))).toBe(45000);
  });

  it("shows the same discount in the Gear List as the payment charges", () => {
    for (const subtotal of [500, 25000, 33333, 149999]) {
      expect(browserDiscountAmount(subtotal, 10)).toBe(discountAmount(subtotal, 10));
    }
  });

  it("keeps the original naira discount when gear is added later, never below zero", () => {
    expect(totalAfterDiscount(80000, 5000)).toBe(75000);
    expect(totalAfterDiscount(3000, 5000)).toBe(0);
    expect(totalAfterDiscount(80000, 0)).toBe(80000);
  });

  it("accepts the code however it is typed", () => {
    expect(normaliseDiscountCode(" ayobami-10 ")).toBe("AYOBAMI-10");
  });

  it("accepts an active code and reports its percentage", async () => {
    expect(await resolveDiscount(fakeDb(AYOBAMI), "ayobami-10", "a@b.co")).toEqual({
      valid: true,
      code: "AYOBAMI-10",
      percent: 10,
    });
  });

  it("rejects unknown, switched-off and malformed codes", async () => {
    expect((await resolveDiscount(fakeDb(null), "NOPE-10")).valid).toBe(false);
    expect((await resolveDiscount(fakeDb({ ...AYOBAMI, active: false }), "AYOBAMI-10")).valid).toBe(false);
    expect((await resolveDiscount(fakeDb(AYOBAMI), "a'; drop")).valid).toBe(false);
  });

  it("blocks a second use only when the code is once per customer", async () => {
    const once = { ...AYOBAMI, once_per_customer: true };
    expect((await resolveDiscount(fakeDb(once, 1), "AYOBAMI-10", "a@b.co")).valid).toBe(false);
    expect((await resolveDiscount(fakeDb(once, 0), "AYOBAMI-10", "a@b.co")).valid).toBe(true);
    expect((await resolveDiscount(fakeDb(AYOBAMI, 3), "AYOBAMI-10", "a@b.co")).valid).toBe(true);
  });
});
