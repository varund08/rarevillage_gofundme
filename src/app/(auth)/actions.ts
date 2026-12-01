"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  clientIp, createSession, destroySession, hashPassword, isRateLimited, recordFailure, verifyPassword,
} from "@/lib/auth";
import { audit } from "@/lib/audit";
import type { FormState } from "@/components/forms";

function safeNext(next: FormDataEntryValue | null): string | null {
  // Only allow same-site relative paths (prevents open redirects).
  return typeof next === "string" && /^\/(?!\/)[\w\-/?=&]*$/.test(next) ? next : null;
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  const ip = await clientIp();
  const keys = [`email:${email}`, `ip:${ip}`];

  if (await isRateLimited(keys)) {
    return { error: "Too many attempts. Please wait 15 minutes and try again." };
  }

  const user = await db.user.findUnique({ where: { email } });
  const ok = await verifyPassword(password, user?.passwordHash ?? null);
  if (!user || !ok) {
    await recordFailure(keys);
    return { error: "That email and password don't match our records." };
  }

  await createSession(user.id);
  await audit(user.id, "login", "User", user.id);
  redirect(safeNext(formData.get("next")) ?? (user.role === "ADMIN" ? "/admin" : "/dashboard"));
}

const signupSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(100),
  email: z.email("Please enter a valid email.").max(200),
  password: z.string().min(10, "Use at least 10 characters for your password.").max(200),
});

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { name, password } = parsed.data;
  const email = parsed.data.email.toLowerCase();

  const ip = await clientIp();
  if (await isRateLimited([`signup:${ip}`])) return { error: "Too many sign-ups from this network. Please try again later." };

  const exists = await db.user.findUnique({ where: { email } });
  if (exists) {
    await recordFailure([`signup:${ip}`]);
    return { error: "An account with this email already exists. Try signing in instead." };
  }

  const user = await db.user.create({ data: { name, email, passwordHash: await hashPassword(password), role: "FAMILY" } });
  await createSession(user.id);
  await audit(user.id, "signup", "User", user.id);
  redirect(safeNext(formData.get("next")) ?? "/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
