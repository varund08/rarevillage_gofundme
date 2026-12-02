import "server-only";
import { db } from "./db";
import { sendReceipt } from "./receipts";

/**
 * Mark a donation paid and credit the fund. Idempotent: Stripe retries
 * webhooks, and the unique donationId on LedgerEntry guarantees a gift can
 * only ever be credited once.
 */
export async function completeDonation(donationId: string, stripePaymentId?: string | null, paidAmountCents?: number) {
  const justCompleted = await db.$transaction(async (tx) => {
    const d = await tx.donation.findUnique({ where: { id: donationId }, include: { fund: true } });
    if (!d || d.status === "SUCCEEDED") return false;

    // Defense in depth: what Stripe charged must equal what we asked for.
    if (paidAmountCents !== undefined && paidAmountCents !== d.amountCents + d.coverFeeCents) {
      throw new Error(`Amount mismatch on donation ${d.id}: paid ${paidAmountCents}`);
    }

    await tx.donation.update({
      where: { id: d.id },
      data: { status: "SUCCEEDED", completedAt: new Date(), stripePaymentId: stripePaymentId ?? undefined },
    });
    await tx.ledgerEntry.create({
      data: {
        fundId: d.fundId,
        type: "DONATION",
        amountCents: d.amountCents,
        description: `Gift from ${d.isAnonymous ? "an anonymous donor" : d.donorName}`,
        donationId: d.id,
      },
    });
    return true;
  });
  // Email the receipt once, outside the transaction. A failed send is logged
  // in EmailLog and can be resent; it never blocks crediting the gift.
  if (justCompleted) await sendReceipt(donationId).catch(() => undefined);
}

export async function refundDonation(stripePaymentId: string) {
  await db.$transaction(async (tx) => {
    const d = await tx.donation.findFirst({ where: { stripePaymentId } });
    if (!d || d.status !== "SUCCEEDED") return;
    await tx.donation.update({ where: { id: d.id }, data: { status: "REFUNDED" } });
    await tx.ledgerEntry.create({
      data: {
        fundId: d.fundId,
        type: "REFUND",
        amountCents: -d.amountCents,
        description: `Refund of gift ${d.receiptNumber}`,
      },
    });
  });
}
