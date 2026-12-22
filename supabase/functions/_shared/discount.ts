// Discount codes for Light House rentals. The owner manages codes in the admin
// dashboard; the maths lives here so checkout and booking changes agree.

export const DISCOUNT_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,29}$/

export const normaliseDiscountCode = (value: unknown) =>
  String(value ?? '').toUpperCase().replace(/\s+/g, '')

/** Naira taken off a subtotal for a percentage code, rounded to whole naira. */
export const discountAmount = (subtotal: number, percent: number) => {
  const sub = Math.max(0, Math.round(Number(subtotal) || 0))
  const pct = Math.max(0, Math.min(100, Number(percent) || 0))
  return Math.round((sub * pct) / 100)
}

/** Amount to pay once a fixed naira discount is taken off; never negative. */
export const totalAfterDiscount = (subtotal: number, discount: number) => {
  const sub = Math.max(0, Math.round(Number(subtotal) || 0))
  return sub - Math.min(sub, Math.max(0, Math.round(Number(discount) || 0)))
}

export type DiscountCheck =
  | { valid: true; code: string; percent: number }
  | { valid: false; message: string }

const INVALID = "That discount code isn't valid."

// deno-lint-ignore no-explicit-any
export const resolveDiscount = async (supabase: any, rawCode: unknown, email?: string | null): Promise<DiscountCheck> => {
  const code = normaliseDiscountCode(rawCode)
  if (!DISCOUNT_CODE_PATTERN.test(code)) return { valid: false, message: INVALID }

  const { data: row, error } = await supabase
    .from('discount_codes')
    .select('code, percent, active, once_per_customer')
    .eq('code', code)
    .maybeSingle()
  if (error) throw error
  if (!row || !row.active) return { valid: false, message: INVALID }

  const who = String(email ?? '').trim().toLowerCase()
  if (row.once_per_customer && who) {
    const { count, error: countError } = await supabase
      .from('rental_reservations')
      .select('id', { count: 'exact', head: true })
      .eq('discount_code', code)
      .eq('status', 'confirmed')
      .ilike('contact_email', who.replace(/[\\%_]/g, (c) => `\\${c}`))
    if (countError) throw countError
    if ((count ?? 0) > 0) return { valid: false, message: "You've already used this discount code." }
  }

  return { valid: true, code: row.code, percent: Number(row.percent) }
}
