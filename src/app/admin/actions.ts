"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { formatCents, parseDollarsToCents } from "@/lib/money";
import { receiptNumber, slugify } from "@/lib/utils";
import type { FormState } from "@/components/forms";

// ---------- Disbursements ----------

export async function approveRequest(id: string) {
  const admin = await requireAdmin();
  const r = await db.disbursement.updateMany({ where: { id, status: "SUBMITTED" }, data: { status: "APPROVED" } });
  if (r.count) await audit(admin.id, "disbursement.approve", "Disbursement", id);
  revalidatePath("/admin", "layout");
}

export async function declineRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id"));
  const note = String(formData.get("note") ?? "").trim().slice(0, 1000);
  if (note.length < 3) return { error: "Add a short note so the family knows why." };
  const r = await db.disbursement.updateMany({
    where: { id, status: { in: ["SUBMITTED", "APPROVED"] } },
    data: { status: "DECLINED", reviewNote: note },
  });
  if (r.count) await audit(admin.id, "disbursement.decline", "Disbursement", id, { note });
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Declined." };
}

export async function markPaid(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id"));
  const paymentRef = String(formData.get("paymentRef") ?? "").trim().slice(0, 120);
  if (!paymentRef) return { error: "Add the check number or transfer reference." };
  const override = formData.get("override") === "on";

  try {
    await db.$transaction(
      async (tx) => {
        const d = await tx.disbursement.findUnique({ where: { id }, include: { fund: true } });
        if (!d || d.status !== "APPROVED") throw new Error("Only approved requests can be marked paid.");

        const sum = await tx.ledgerEntry.aggregate({ where: { fundId: d.fundId }, _sum: { amountCents: true } });
        const balance = sum._sum.amountCents ?? 0;
        if (balance < d.amountCents && !override) {
          throw new Error(`The fund only has ${formatCents(balance)} available. Tick "pay anyway" to allow a negative balance.`);
        }

        await tx.disbursement.update({ where: { id }, data: { status: "PAID", paidAt: new Date(), paymentRef } });
        await tx.ledgerEntry.create({
          data: {
            fundId: d.fundId,
            type: "DISBURSEMENT",
            amountCents: -d.amountCents,
            description: `${d.type === "INVOICE" ? "Paid invoice" : "Reimbursement"}: ${d.payee}`,
            disbursementId: d.id,
            createdById: admin.id,
          },
        });
      },
      // Serializable so two staff can't pay against the same balance at once.
      { isolationLevel: "Serializable" },
    );
  } catch (e) {
    return { error: (e as Error).message };
  }
  await audit(admin.id, "disbursement.paid", "Disbursement", id, { paymentRef, override });
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Marked paid. The family can see it now." };
}

// ---------- Applications ----------

export async function approveApplication(id: string) {
  const admin = await requireAdmin();
  const app = await db.application.findUnique({ where: { id } });
  if (!app || app.status !== "SUBMITTED") return;

  let slug = slugify(app.fundName) || "fund";
  for (let i = 2; await db.fund.findUnique({ where: { slug } }); i++) slug = `${slugify(app.fundName)}-${i}`;

  const fund = await db.$transaction(async (tx) => {
    const f = await tx.fund.create({
      data: {
        slug,
        name: app.fundName,
        beneficiaryName: app.beneficiaryName,
        diagnosis: app.diagnosis,
        goalCents: app.goalCents,
        researchPartner: app.researchPartner,
        location: [app.city, app.state].filter(Boolean).join(", ") || null,
        story: app.diagnosisDetail,
        members: { create: { userId: app.userId } },
      },
    });
    await tx.application.update({ where: { id }, data: { status: "APPROVED", reviewedAt: new Date(), fundId: f.id } });
    return f;
  });
  await audit(admin.id, "application.approve", "Application", id, { fundId: fund.id });
  revalidatePath("/admin", "layout");
}

export async function declineApplication(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id"));
  const note = String(formData.get("note") ?? "").trim().slice(0, 2000);
  if (note.length < 3) return { error: "Add a note for the family." };
  await db.application.updateMany({ where: { id, status: "SUBMITTED" }, data: { status: "DECLINED", reviewNote: note, reviewedAt: new Date() } });
  await audit(admin.id, "application.decline", "Application", id);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Declined." };
}

// ---------- Funds ----------

export async function setFundStatus(fundId: string, status: "ACTIVE" | "PAUSED" | "CLOSED") {
  const admin = await requireAdmin();
  await db.fund.update({ where: { id: fundId }, data: { status } });
  await audit(admin.id, "fund.status", "Fund", fundId, { status });
  revalidatePath("/admin", "layout");
}

const adjustmentSchema = z.object({
  fundId: z.string().min(1),
  kind: z.enum(["offline_gift", "adjustment"]),
  direction: z.enum(["in", "out"]).optional(),
  amount: z.string(),
  description: z.string().trim().min(3, "Describe this entry.").max(300),
  donorName: z.string().trim().max(100).optional(),
  donorEmail: z.string().trim().max(200).optional(),
});

/** Record a check/wire gift or a manual correction. Never edits history. */
export async function recordEntry(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = adjustmentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const v = parsed.data;
  const cents = parseDollarsToCents(v.amount);
  if (!cents) return { error: "Enter an amount, like 500.00." };

  if (v.kind === "offline_gift") {
    await db.$transaction(async (tx) => {
      const d = await tx.donation.create({
        data: {
          fundId: v.fundId, amountCents: cents, donorName: v.donorName || "Offline donor", donorEmail: v.donorEmail || "",
          status: "SUCCEEDED", completedAt: new Date(), receiptNumber: receiptNumber(), message: null,
        },
      });
      await tx.ledgerEntry.create({
        data: { fundId: v.fundId, type: "DONATION", amountCents: cents, description: `${v.description} (${d.donorName})`, donationId: d.id, createdById: admin.id },
      });
    });
  } else {
    const signed = v.direction === "out" ? -cents : cents;
    await db.ledgerEntry.create({ data: { fundId: v.fundId, type: "ADJUSTMENT", amountCents: signed, description: v.description, createdById: admin.id } });
  }
  await audit(admin.id, `ledger.${v.kind}`, "Fund", v.fundId, { cents, direction: v.direction, description: v.description });
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Recorded." };
}

export async function addMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const fundId = String(formData.get("fundId"));
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const user = await db.user.findUnique({ where: { email } });
  if (!user) return { error: "No account with that email. Ask them to create one first." };
  await db.fundMember.upsert({ where: { userId_fundId: { userId: user.id, fundId } }, create: { userId: user.id, fundId }, update: {} });
  await audit(admin.id, "fund.member.add", "Fund", fundId, { userId: user.id });
  revalidatePath("/admin", "layout");
  return { ok: true, message: `${user.name} can now manage this fund.` };
}

// ---------- Messages & receipts ----------

export async function adminMarkMessageRead(messageId: string) {
  await requireAdmin();
  await db.fundMessage.updateMany({ where: { id: messageId, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/admin", "layout");
}

export async function adminResendReceipt(donationId: string) {
  const admin = await requireAdmin();
  const { sendReceipt } = await import("@/lib/receipts");
  await sendReceipt(donationId);
  await audit(admin.id, "receipt.resend", "Donation", donationId);
  revalidatePath("/admin/gifts");
}
