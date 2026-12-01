import "server-only";
import Stripe from "stripe";

let client: Stripe | null = null;

export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client ??= new Stripe(key);
  return client;
}

/**
 * Demo payments let reviewers click through a donation without Stripe keys.
 * They are refused in production builds no matter what the env flag says.
 */
export function demoPaymentsEnabled(): boolean {
  return (
    !process.env.STRIPE_SECRET_KEY &&
    process.env.DEMO_PAYMENTS === "true" &&
    (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_IN_PROD === "true")
  );
}

export function appUrl(): string {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
