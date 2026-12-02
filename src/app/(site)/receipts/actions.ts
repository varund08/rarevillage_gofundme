"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp } from "@/lib/auth";
import { overLimit } from "@/lib/ratelimit";
import { escapeHtml, layout, sendEmail } from "@/lib/email";
import { sendReceipt } from "@/lib/receipts";
import type { FormState } from "@/components/forms";

const SAME_ANSWER =
  "If we have gifts under that email, we've sent your receipts there. It can take a few minutes. Check your spam folder too.";

/** Public: email every receipt we have for an address. Never reveals whether the address exists. */
export async function lookupReceipts(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.email().max(200).safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { error: "Please enter the email you used when you gave." };
  const email = parsed.data;
  if (formData.get("website")) return { message: SAME_ANSWER }; // honeypot

  const ip = await clientIp();
  if ((await overLimit(`receipts:ip:${ip}`, 10, 60)) || (await overLimit(`receipts:email:${email}`, 3, 60))) {
    return { error: "Too many requests. Please try again in an hour." };
  }

  const gifts = await db.donation.findMany({
    where: { donorEmail: email, status: "SUCCEEDED" },
    orderBy: { completedAt: "desc" },
    take: 100,
    include: { fund: { select: { name: true } } },
  });
  if (gifts.length === 1) {
    await sendReceipt(gifts[0].id);
  } else if (gifts.length > 1) {
    const usd = (c: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(c / 100);
    const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const total = gifts.reduce((n, g) => n + g.amountCents, 0);
    const lines = gifts.map((g) => [day(g.completedAt ?? g.createdAt), g.fund.name, usd(g.amountCents), g.receiptNumber]);
    const legal = "Rare Village Foundation is a 501(c)(3) public charity (EIN 83-4699994). No goods or services were provided in exchange for these gifts.";
    await sendEmail({
      kind: "receipt_lookup",
      to: email,
      subject: "Your Rare Village giving receipts",
      text: `Here are your ${gifts.length} gifts to Rare Village funds (total ${usd(total)}):\n\n${lines.map((l) => l.join(" · ")).join("\n")}\n\n${legal}`,
      html: layout(
        "Your giving receipts",
        `<p style="font-size:15px;line-height:1.6;margin:0 0 16px">Here are your ${gifts.length} gifts to Rare Village funds, totaling <strong>${usd(total)}</strong>.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px">
<tr style="color:#8a929d;text-align:left"><th style="padding:6px 0">Date</th><th>Fund</th><th align="right">Gift</th><th align="right">Receipt</th></tr>
${lines.map((l) => `<tr><td style="padding:7px 0;border-top:1px solid #f4eee9">${escapeHtml(l[0])}</td><td style="border-top:1px solid #f4eee9">${escapeHtml(l[1])}</td><td align="right" style="border-top:1px solid #f4eee9;font-weight:bold">${escapeHtml(l[2])}</td><td align="right" style="border-top:1px solid #f4eee9;color:#55606f">${escapeHtml(l[3])}</td></tr>`).join("")}
</table>
<p style="font-size:12px;line-height:1.6;color:#8a929d;margin:18px 0 0">${escapeHtml(legal)}</p>`,
      ),
    });
  }
  return { message: SAME_ANSWER };
}

/** Thank-you page: re-send this one receipt. The checkout session id proves the visitor made the gift. */
export async function resendThisReceipt(sessionId: string): Promise<FormState> {
  if (!sessionId || sessionId.length > 300) return { error: "We couldn't find that gift." };
  const d = await db.donation.findUnique({ where: { stripeSessionId: sessionId } });
  if (!d || d.status !== "SUCCEEDED") return { error: "We couldn't find that gift." };
  if (await overLimit(`receipts:donation:${d.id}`, 3, 60)) return { error: "We've already re-sent this receipt a few times. Please check your spam folder." };
  const ok = await sendReceipt(d.id);
  return ok ? { message: `Sent to ${d.donorEmail}.` } : { error: "We couldn't send the email just now. Please try again in a few minutes." };
}
