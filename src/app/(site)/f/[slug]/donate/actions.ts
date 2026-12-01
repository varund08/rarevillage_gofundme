"use server";

import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { feePercent, processingFeeFor } from "@/lib/money";
import { receiptNumber } from "@/lib/utils";
import { appUrl, demoPaymentsEnabled, stripe } from "@/lib/stripe";
import { completeDonation } from "@/lib/donations";
import type { FormState } from "@/components/forms";

const MIN_CENTS = 500; // $5
const MAX_CENTS = 100_000_00; // $100,000 online; larger gifts by check/wire

const schema = z.object({
  fundId: z.string().min(1),
  amountCents: z.coerce.number().int().min(MIN_CENTS, "The smallest gift online is $5.").max(MAX_CENTS, "For gifts over $100,000, please contact us so we can help."),
  coverFees: z.enum(["on"]).optional(),
  donorName: z.string().trim().min(1, "Please add your name. You can still give anonymously.").max(100),
  donorEmail: z.email("Please enter a valid email for your receipt.").max(200),
  isAnonymous: z.enum(["on"]).optional(),
  inHonorOf: z.string().trim().max(120).optional(),
  message: z.string().trim().max(1000).optional(),
});

export async function startDonation(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const v = parsed.data;

  const fund = await db.fund.findUnique({ where: { id: v.fundId } });
  if (!fund || !fund.published || fund.status !== "ACTIVE") {
    return { error: "This fund isn't accepting gifts right now." };
  }

  // Never trust a fee amount from the browser; recompute it here.
  const coverFeeCents = v.coverFees ? processingFeeFor(v.amountCents, feePercent()) : 0;

  const donation = await db.donation.create({
    data: {
      fundId: fund.id,
      amountCents: v.amountCents,
      coverFeeCents,
      donorName: v.donorName,
      donorEmail: v.donorEmail.toLowerCase(),
      isAnonymous: !!v.isAnonymous,
      inHonorOf: v.inHonorOf || null,
      message: v.message || null,
      receiptNumber: receiptNumber(),
    },
  });

  const s = stripe();
  if (!s) {
    if (!demoPaymentsEnabled()) return { error: "Online giving is temporarily unavailable. Please try again soon." };
    const demoSession = `demo_${randomBytes(18).toString("base64url")}`;
    await db.donation.update({ where: { id: donation.id }, data: { stripeSessionId: demoSession } });
    await completeDonation(donation.id, null);
    redirect(`/thank-you?session_id=${demoSession}`);
  }

  const session = await s.checkout.sessions.create({
    mode: "payment",
    submit_type: "donate",
    customer_email: donation.donorEmail,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: donation.amountCents + coverFeeCents,
          product_data: {
            name: `Gift to ${fund.name}`,
            description: coverFeeCents ? `Includes ${(coverFeeCents / 100).toFixed(2)} to cover processing` : undefined,
          },
        },
      },
    ],
    metadata: { donationId: donation.id, fundId: fund.id },
    payment_intent_data: {
      metadata: { donationId: donation.id, fundId: fund.id },
      description: `Rare Village gift ${donation.receiptNumber} — ${fund.name}`,
    },
    success_url: `${appUrl()}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl()}/f/${fund.slug}/donate?canceled=1`,
  });

  await db.donation.update({ where: { id: donation.id }, data: { stripeSessionId: session.id } });
  redirect(session.url!);
}
