import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { cache } from "react";
import { db } from "./db";
import type { Role } from "@prisma/client";

const COOKIE = "rv_session";
const SESSION_DAYS = 14;
const BCRYPT_COST = 12;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, BCRYPT_COST);
}

// A fixed hash to compare against when the email is unknown, so response time
// doesn't reveal which emails have accounts.
const DUMMY_HASH = "$2b$12$29yYnUPzglS8xuba/x1r8ebCih/gK7kNemUicVsbmkl.jXep23oTW";

export async function verifyPassword(pw: string, hash: string | null) {
  return bcrypt.compare(pw, hash ?? DUMMY_HASH);
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.session.create({ data: { tokenHash: sha256(token), userId, expiresAt } });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(COOKIE);
}

export type SessionUser = { id: string; email: string; name: string; role: Role };

/** The signed-in user, or null. Cached per request. */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { select: { id: true, email: true, name: true, role: true } } },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
});

export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

/**
 * Every read or write of a fund's private data goes through this. Admins can
 * see every fund; families only the funds they are members of.
 */
export async function requireFundAccess(fundId: string): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role === "ADMIN") return user;
  const member = await db.fundMember.findUnique({
    where: { userId_fundId: { userId: user.id, fundId } },
  });
  if (!member) redirect("/dashboard");
  return user;
}

// ---- Rate limiting (DB-backed so it works across serverless instances) ----

const WINDOW_MS = 15 * 60_000;
// Per-account limits are strict; per-IP limits are looser because a family or
// an office may share one network.
const limitFor = (key: string) => (key.startsWith("ip:") ? 30 : 8);

export async function isRateLimited(keys: string[]) {
  const since = new Date(Date.now() - WINDOW_MS);
  for (const key of keys) {
    const n = await db.loginAttempt.count({ where: { key, createdAt: { gte: since } } });
    if (n >= limitFor(key)) return true;
  }
  return false;
}

export async function recordFailure(keys: string[]) {
  await db.loginAttempt.createMany({ data: keys.map((key) => ({ key })) });
}
