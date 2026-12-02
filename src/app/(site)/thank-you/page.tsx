import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import { completeDonation } from "@/lib/donations";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { ResendButton } from "../receipts/ReceiptForms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Thank you", robots: { index: false } };

export default async function ThankYou({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const sessionId = (await searchParams).session_id;
  if (!sessionId || sessionId.length > 300) notFound();

  let donation = await db.donation.findUnique({ where: { stripeSessionId: sessionId }, include: { fund: true } });
  if (!donation) notFound();

  // The webhook is the main path, but if the donor lands here first we confirm
  // with Stripe directly. completeDonation is idempotent, so both can run.
  const s = stripe();
  if (donation.status === "PENDING" && s) {
    const session = await s.checkout.sessions.retrieve(sessionId);
    if (session.payment_status === "paid" && session.metadata?.donationId === donation.id) {
      const pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
      await completeDonation(donation.id, pi, session.amount_total ?? undefined);
      donation = await db.donation.findUnique({ where: { id: donation.id }, include: { fund: true } });
    }
  }
  if (!donation) notFound();

  const firstName = donation.donorName.split(" ")[0];
  const done = donation.status === "SUCCEEDED";

  return (
    <div className="mx-auto max-w-2xl px-5 py-20 text-center">
      <p className="font-serif text-6xl text-teal" aria-hidden>♡</p>
      <h1 className="mt-4 text-4xl md:text-5xl">{done ? `Thank you, ${firstName}.` : "Your gift is on its way."}</h1>
      <p className="mt-5 text-lg text-ink-soft leading-relaxed">
        {done
          ? `Your gift of ${formatCents(donation.amountCents)} is now in ${donation.fund.name}. The family will see it in their portal right away.`
          : "We're confirming your payment with the bank. This page will show your receipt once it clears. You'll also get an email."}
      </p>

      {done && (
        <div className="card mt-10 p-6 text-left text-sm">
          <p className="font-semibold text-base">Your receipt</p>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            <dt className="text-ink-soft">Receipt no.</dt><dd>{donation.receiptNumber}</dd>
            <dt className="text-ink-soft">Date</dt><dd>{formatDate(donation.completedAt ?? donation.createdAt, "long")}</dd>
            <dt className="text-ink-soft">Fund</dt><dd>{donation.fund.name}</dd>
            <dt className="text-ink-soft">Gift</dt><dd>{formatCents(donation.amountCents)}</dd>
            {donation.coverFeeCents > 0 && (<><dt className="text-ink-soft">Processing covered</dt><dd>{formatCents(donation.coverFeeCents)}</dd></>)}
            <dt className="text-ink-soft">Total charged</dt><dd className="font-semibold">{formatCents(donation.amountCents + donation.coverFeeCents)}</dd>
          </dl>
          <p className="mt-5 text-xs text-ink-faint leading-relaxed">
            Rare Village Foundation is a 501(c)(3) public charity. No goods or services were provided in exchange for this gift. Please keep
            this receipt for your tax records.
          </p>
          <p className="mt-4 text-sm text-ink-soft">
            {donation.receiptSentAt ? <>We also emailed this receipt to {donation.donorEmail}.</> : <>We&rsquo;re emailing this receipt to {donation.donorEmail}.</>}
          </p>
          <ResendButton sessionId={sessionId} />
        </div>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href={`/f/${donation.fund.slug}`} className="btn btn-navy">Back to {donation.fund.name}</Link>
        <Link href="/funds" className="btn btn-ghost">Meet other families</Link>
      </div>
    </div>
  );
}
