"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireFundAccess } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { readUpload } from "@/lib/files";
import { parseDollarsToCents } from "@/lib/money";
import type { FormState } from "@/components/forms";
import { CATEGORIES } from "@/lib/constants";

// ---------- Invoices & reimbursements ----------

const requestSchema = z.object({
  fundId: z.string().min(1),
  type: z.enum(["INVOICE", "REIMBURSEMENT"]),
  payee: z.string().trim().min(2, "Who should be paid?").max(160),
  amount: z.string(),
  category: z.enum(CATEGORIES),
  description: z.string().trim().min(5, "Please describe what this is for.").max(2000),
  invoiceNumber: z.string().trim().max(80).optional(),
  dueDate: z.string().optional(),
});

export async function submitRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = requestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const v = parsed.data;
  const user = await requireFundAccess(v.fundId);

  const amountCents = parseDollarsToCents(v.amount);
  if (!amountCents || amountCents < 100) return { error: "Please enter the amount, like 1,250.00." };
  if (amountCents > 5_000_000_00) return { error: "That amount looks too large. Please contact Rare Village." };

  let upload;
  try {
    upload = await readUpload(formData.get("document"), "document");
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (!upload) return { error: v.type === "INVOICE" ? "Please attach the invoice." : "Please attach your receipt." };

  const due = v.dueDate ? new Date(v.dueDate) : null;
  const d = await db.disbursement.create({
    data: {
      fundId: v.fundId,
      type: v.type,
      payee: v.payee,
      amountCents,
      category: v.category,
      description: v.description,
      invoiceNumber: v.invoiceNumber || null,
      dueDate: due && !isNaN(due.getTime()) ? due : null,
      submittedById: user.id,
      documents: { create: { ...upload, fundId: v.fundId, uploadedById: user.id, isPublic: false } },
    },
  });
  await audit(user.id, "disbursement.submit", "Disbursement", d.id, { amountCents, type: v.type });
  revalidatePath(`/dashboard/${v.fundId}`, "layout");
  return { ok: true, message: "Sent. Rare Village will review it and you'll see the status change here." };
}

// ---------- Fundraising page ----------

const pageSchema = z.object({
  fundId: z.string().min(1),
  name: z.string().trim().min(3).max(100),
  beneficiaryName: z.string().trim().min(1).max(80),
  diagnosis: z.string().trim().max(120),
  tagline: z.string().trim().max(220),
  story: z.string().trim().max(15000),
  goal: z.string(),
  template: z.enum(["STORY", "JOURNEY", "SIMPLE"]),
  location: z.string().trim().max(100).optional(),
  researchPartner: z.string().trim().max(120).optional(),
  researchUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(300)]).optional(),
});

export async function savePage(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = pageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { error: i?.path[0] === "researchUrl" ? "The partner link must start with https://" : i?.message };
  }
  const v = parsed.data;
  const user = await requireFundAccess(v.fundId);
  const goalCents = v.goal ? parseDollarsToCents(v.goal) : 0;
  if (goalCents === null) return { error: "Please enter the goal as a number, like 50,000." };

  let coverImageId: string | undefined;
  try {
    const img = await readUpload(formData.get("cover"), "image");
    if (img) {
      const f = await db.storedFile.create({ data: { ...img, fundId: v.fundId, uploadedById: user.id, isPublic: true } });
      coverImageId = f.id;
    }
  } catch (e) {
    return { error: (e as Error).message };
  }

  const fund = await db.fund.update({
    where: { id: v.fundId },
    data: {
      name: v.name,
      beneficiaryName: v.beneficiaryName,
      diagnosis: v.diagnosis,
      tagline: v.tagline,
      story: v.story,
      goalCents,
      template: v.template,
      location: v.location || null,
      researchPartner: v.researchPartner || null,
      researchUrl: v.researchUrl || null,
      ...(coverImageId && { coverImageId }),
    },
  });
  await audit(user.id, "fund.page.update", "Fund", fund.id);
  revalidatePath(`/f/${fund.slug}`);
  revalidatePath(`/dashboard/${fund.id}/page-editor`);
  return { ok: true, message: "Your page is saved." };
}

export async function setPublished(fundId: string, published: boolean) {
  const user = await requireFundAccess(fundId);
  const fund = await db.fund.update({ where: { id: fundId }, data: { published } });
  await audit(user.id, published ? "fund.publish" : "fund.unpublish", "Fund", fundId);
  revalidatePath(`/f/${fund.slug}`);
  revalidatePath(`/dashboard/${fundId}/page-editor`);
}

// ---------- Milestones & updates ----------

const milestoneSchema = z.object({
  fundId: z.string().min(1),
  title: z.string().trim().min(2, "Give the milestone a short title.").max(140),
  description: z.string().trim().max(1000),
  target: z.string(),
});

export async function addMilestone(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = milestoneSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const v = parsed.data;
  await requireFundAccess(v.fundId);
  const targetCents = v.target ? parseDollarsToCents(v.target) : 0;
  if (targetCents === null) return { error: "Enter the amount as a number, like 25,000." };
  const count = await db.milestone.count({ where: { fundId: v.fundId } });
  await db.milestone.create({ data: { fundId: v.fundId, title: v.title, description: v.description, targetCents, sortOrder: count } });
  revalidatePath(`/dashboard/${v.fundId}/milestones`);
  return { ok: true, message: "Milestone added." };
}

export async function toggleMilestone(fundId: string, milestoneId: string) {
  await requireFundAccess(fundId);
  const m = await db.milestone.findFirst({ where: { id: milestoneId, fundId } });
  if (!m) return;
  await db.milestone.update({ where: { id: m.id }, data: { reachedAt: m.reachedAt ? null : new Date() } });
  revalidatePath(`/dashboard/${fundId}/milestones`);
}

export async function deleteMilestone(fundId: string, milestoneId: string) {
  await requireFundAccess(fundId);
  await db.milestone.deleteMany({ where: { id: milestoneId, fundId } });
  revalidatePath(`/dashboard/${fundId}/milestones`);
}

const updateSchema = z.object({
  fundId: z.string().min(1),
  title: z.string().trim().min(2, "Add a title.").max(160),
  body: z.string().trim().min(5, "Write a few words.").max(8000),
});

export async function postUpdate(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = updateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const v = parsed.data;
  const user = await requireFundAccess(v.fundId);
  const u = await db.fundUpdate.create({ data: { fundId: v.fundId, title: v.title, body: v.body } });
  await audit(user.id, "fund.update.post", "FundUpdate", u.id);
  revalidatePath(`/dashboard/${v.fundId}/milestones`);
  return { ok: true, message: "Update posted to your page." };
}

// ---------- Messages ----------

export async function markMessageRead(fundId: string, messageId: string) {
  await requireFundAccess(fundId);
  await db.fundMessage.updateMany({ where: { id: messageId, fundId, readAt: null }, data: { readAt: new Date() } });
  revalidatePath(`/dashboard/${fundId}`, "layout");
}
