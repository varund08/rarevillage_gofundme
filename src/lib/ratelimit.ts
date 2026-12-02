import "server-only";
import { db } from "./db";

/**
 * Simple fixed-window limiter backed by Postgres (works across serverless
 * instances). Records the attempt and returns true if the caller is over the limit.
 */
export async function overLimit(key: string, max: number, windowMinutes: number): Promise<boolean> {
  const since = new Date(Date.now() - windowMinutes * 60_000);
  const n = await db.loginAttempt.count({ where: { key, createdAt: { gte: since } } });
  if (n >= max) return true;
  await db.loginAttempt.create({ data: { key } });
  return false;
}
