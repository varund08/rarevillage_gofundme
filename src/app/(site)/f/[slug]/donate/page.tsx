import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { feePercent } from "@/lib/money";
import { demoPaymentsEnabled } from "@/lib/stripe";
import { FundCover } from "@/components/FundCover";
import { DonateForm } from "./DonateForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Give" };

export default async function DonatePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ canceled?: string }>;
}) {
  const fund = await db.fund.findUnique({ where: { slug: (await params).slug } });
  if (!fund || !fund.published) notFound();
  const canceled = (await searchParams).canceled;

  return (
    <div className="mx-auto max-w-5xl px-5 py-12 grid gap-10 md:grid-cols-[300px_1fr]">
      <div>
        <Link href={`/f/${fund.slug}`} className="text-sm text-ink-soft hover:text-ink">← Back to {fund.name}</Link>
        <FundCover imageId={fund.coverImageId} isLogo={fund.coverIsLogo} name={fund.beneficiaryName} className="mt-5 aspect-[4/3]" />
        <p className="mt-4 text-sm text-ink-soft">You&rsquo;re giving to</p>
        <p className="font-serif text-2xl leading-snug">{fund.name}</p>
      </div>
      <div className="card p-6 md:p-9">
        <h1 className="text-3xl">Make a gift</h1>
        <p className="mt-2 text-ink-soft">Every dollar goes to {fund.name}, held by Rare Village Foundation.</p>
        {canceled && (
          <p className="mt-5 rounded-xl bg-sand px-4 py-3 text-sm">Your payment was canceled and you weren&rsquo;t charged. You can try again whenever you&rsquo;re ready.</p>
        )}
        {fund.status !== "ACTIVE" ? (
          <p className="mt-8 text-ink-soft">This fund isn&rsquo;t accepting gifts right now.</p>
        ) : (
          <div className="mt-8">
            <DonateForm fundId={fund.id} beneficiary={fund.name} feePct={feePercent()} demo={demoPaymentsEnabled()} />
          </div>
        )}
      </div>
    </div>
  );
}
