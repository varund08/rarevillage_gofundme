// All money is integer cents. These helpers are the only place we convert.

export function formatCents(cents: number, opts: { whole?: boolean } = {}): string {
  const whole = opts.whole ?? false;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}

/** Parse user input like "1,250.50" or "$40" into cents. Returns null if invalid. */
export function parseDollarsToCents(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [d, c = ""] = cleaned.split(".");
  const cents = Number(d) * 100 + Number(c.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) return null;
  return cents;
}

/**
 * Estimated card processing cost so a donor can choose to cover it.
 * Stripe's nonprofit rate is 2.2% + 30¢; the standard rate is 2.9% + 30¢.
 * The server passes STRIPE_FEE_PERCENT (e.g. "2.2") so client and server agree.
 */
export function processingFeeFor(giftCents: number, feePercent: number): number {
  const pct = feePercent / 100;
  // Gross up so the fund receives the full gift after fees.
  const gross = Math.ceil((giftCents + 30) / (1 - pct));
  return gross - giftCents;
}

export function percent(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.min(100, Math.round((part / whole) * 100));
}

export function feePercent(): number {
  const n = Number(process.env.STRIPE_FEE_PERCENT ?? "2.9");
  return Number.isFinite(n) && n >= 0 && n < 10 ? n : 2.9;
}
