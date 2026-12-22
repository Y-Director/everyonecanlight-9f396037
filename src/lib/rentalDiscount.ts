/** Discount code the visitor applied in the Gear List; kept for this browser tab only. */
export type AppliedDiscount = { code: string; percent: number };

const KEY = "ecl-discount";

export const readAppliedDiscount = (): AppliedDiscount | null => {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    return v && typeof v.code === "string" && Number(v.percent) > 0
      ? { code: v.code, percent: Number(v.percent) }
      : null;
  } catch {
    return null;
  }
};

export const storeAppliedDiscount = (d: AppliedDiscount | null) => {
  try {
    if (d) sessionStorage.setItem(KEY, JSON.stringify(d));
    else sessionStorage.removeItem(KEY);
  } catch {
    /* private mode: the code simply won't survive a reload */
  }
};

/** Mirrors the payment function's rounding so the Gear List shows the amount Paystack charges. */
export const discountAmount = (subtotal: number, percent: number) =>
  Math.round((Math.max(0, subtotal) * Math.max(0, Math.min(100, percent))) / 100);
