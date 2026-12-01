"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { parseDollarsToCents } from "@/lib/money";
import type { FormState } from "@/components/forms";

const base = z.object({
  fundName: z.string().trim().min(3, "Please name your fund.").max(100),
  beneficiaryName: z.string().trim().min(1, "Who is the fund for?").max(80),
  relationship: z.string().trim().min(2, "How are you related to them?").max(60),
  diagnosis: z.string().trim().min(2, "Please enter the diagnosis.").max(120),
  diagnosisDetail: z.string().trim().max(4000),
  purpose: z.string().trim().max(4000),
  researchPartner: z.string().trim().max(120).optional(),
  goal: z.string(),
  phone: z.string().trim().max(30),
  city: z.string().trim().max(80),
  state: z.string().trim().max(40),
});

export async function saveApplication(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const intent = formData.get("intent") === "submit" ? "submit" : "draft";
  const parsed = base.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const v = parsed.data;
  const goalCents = v.goal ? parseDollarsToCents(v.goal) : 0;
  if (goalCents === null) return { error: "Enter your goal as a number, like 50,000." };

  const existing = await db.application.findFirst({ where: { userId: user.id, status: "DRAFT" } });

  let signature: { agreedToTerms: boolean; signatureName: string; signedAt: Date; signedIp: string; status: "SUBMITTED" } | undefined;
  if (intent === "submit") {
    if (v.diagnosisDetail.length < 20) return { error: "Please tell us a little more about the diagnosis." };
    if (v.purpose.length < 20) return { error: "Please tell us a little more about what the fund will pay for." };
    if (!v.phone || !v.city || !v.state) return { error: "Please add your phone number, city and state." };
    if (formData.get("agree") !== "on") return { error: "Please read and agree to the fiscal sponsorship terms." };
    const sig = String(formData.get("signatureName") ?? "").trim();
    if (sig.toLowerCase() !== user.name.trim().toLowerCase()) {
      return { error: `To sign, type your full name exactly as on your account: ${user.name}` };
    }
    signature = { agreedToTerms: true, signatureName: sig, signedAt: new Date(), signedIp: await clientIp(), status: "SUBMITTED" };
  }

  const data = {
    fundName: v.fundName, beneficiaryName: v.beneficiaryName, relationship: v.relationship, diagnosis: v.diagnosis,
    diagnosisDetail: v.diagnosisDetail, purpose: v.purpose, researchPartner: v.researchPartner || null, goalCents,
    phone: v.phone, city: v.city, state: v.state, ...signature,
  };
  const app = existing
    ? await db.application.update({ where: { id: existing.id }, data })
    : await db.application.create({ data: { ...data, userId: user.id } });

  await audit(user.id, intent === "submit" ? "application.submit" : "application.save", "Application", app.id);
  if (intent === "submit") redirect("/dashboard");
  return { ok: true, message: "Saved. You can come back and finish any time." };
}
