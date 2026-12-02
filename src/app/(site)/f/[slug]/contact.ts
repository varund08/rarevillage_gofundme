"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp } from "@/lib/auth";
import { overLimit } from "@/lib/ratelimit";
import { fundMessageEmail, sendEmail } from "@/lib/email";
import { appUrl } from "@/lib/stripe";
import type { FormState } from "@/components/forms";

const schema = z.object({
  fundId: z.string().min(1),
  senderName: z.string().trim().min(1, "Please add your name.").max(100),
  senderEmail: z.email("Please enter your email so the family can reply.").max(200),
  body: z.string().trim().min(5, "Please write a short message.").max(3000, "Please keep your message under 3,000 characters."),
});

export async function sendFundMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  // Honeypot: real visitors never see or fill this field.
  if (formData.get("website")) return { ok: true, message: "Thank you. Your message was sent." };

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const v = parsed.data;

  const fund = await db.fund.findUnique({
    where: { id: v.fundId },
    include: { members: { include: { user: { select: { email: true } } } } },
  });
  if (!fund || !fund.published) return { error: "This fund isn't accepting messages right now." };

  const ip = await clientIp();
  if ((await overLimit(`contact:ip:${ip}`, 5, 60)) || (await overLimit(`contact:email:${v.senderEmail.toLowerCase()}`, 5, 60))) {
    return { error: "You've sent several messages recently. Please try again in an hour." };
  }

  await db.fundMessage.create({
    data: { fundId: fund.id, senderName: v.senderName, senderEmail: v.senderEmail.toLowerCase(), body: v.body, ip },
  });

  // Notify the family. A fund with no family account yet (for example, one
  // imported from GoFundMe Pro) goes to Rare Village staff instead.
  let recipients = fund.members.map((m) => ({ email: m.user.email, url: `${appUrl()}/dashboard/${fund.id}/messages` }));
  if (recipients.length === 0) {
    const admins = await db.user.findMany({ where: { role: "ADMIN" }, select: { email: true } });
    recipients = admins.map((a) => ({ email: a.email, url: `${appUrl()}/admin/messages` }));
  }
  for (const r of recipients) {
    const mail = fundMessageEmail({ fundName: fund.name, senderName: v.senderName, senderEmail: v.senderEmail, body: v.body, portalUrl: r.url });
    await sendEmail({ kind: "fund_message", to: r.email, replyTo: v.senderEmail, ...mail });
  }

  return { ok: true, message: "Thank you. Your message was sent to the family, and they can reply to you by email." };
}
