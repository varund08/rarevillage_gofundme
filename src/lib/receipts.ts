import "server-only";
import { db } from "./db";
import { receiptEmail, sendEmail } from "./email";

/** Email (or re-email) the receipt for one completed gift. */
export async function sendReceipt(donationId: string): Promise<boolean> {
  const d = await db.donation.findUnique({ where: { id: donationId }, include: { fund: { select: { name: true } } } });
  if (!d || d.status !== "SUCCEEDED" || !d.donorEmail) return false;
  const mail = receiptEmail({
    donorName: d.donorName,
    receiptNumber: d.receiptNumber,
    date: d.completedAt ?? d.createdAt,
    fundName: d.fund.name,
    amountCents: d.amountCents,
    coverFeeCents: d.coverFeeCents,
  });
  const { ok } = await sendEmail({ kind: "receipt", to: d.donorEmail, donationId: d.id, ...mail });
  if (ok) await db.donation.update({ where: { id: d.id }, data: { receiptSentAt: new Date() } });
  return ok;
}
