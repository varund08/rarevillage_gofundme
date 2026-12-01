import Link from "next/link";
import { db } from "@/lib/db";
import { raisedByFund } from "@/lib/funds";
import { FundCard } from "@/components/FundCard";
import { formatCents } from "@/lib/money";
import { FundCover } from "@/components/FundCover";
import { ProgressBar } from "@/components/Progress";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Home() {
  const all = await db.fund.findMany({ where: { published: true, status: { not: "CLOSED" } } });
  const raised = await raisedByFund(all.map((f) => f.id));
  // Show the funds with the most momentum on the home page.
  const funds = [...all].sort((a, b) => (raised.get(b.id) ?? 0) - (raised.get(a.id) ?? 0)).slice(0, 6);
  const total = await db.ledgerEntry.aggregate({ where: { type: { in: ["DONATION", "REFUND"] } }, _sum: { amountCents: true } });
  const familyCount = await db.fund.count({ where: { published: true } });
  // Feature the family with a photo and the most momentum.
  const featured = [...all].sort((a, b) => Number(!!b.coverImageId && !b.coverIsLogo) - Number(!!a.coverImageId && !a.coverIsLogo) || (raised.get(b.id) ?? 0) - (raised.get(a.id) ?? 0))[0];
  const recentPaid = await db.disbursement.findMany({
    where: { status: "PAID", fund: { published: true } },
    orderBy: { paidAt: "desc" },
    take: 4,
    select: { id: true, category: true, amountCents: true, paidAt: true, fund: { select: { name: true, slug: true } } },
  });

  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pt-14 pb-20 md:pt-20 grid gap-12 md:grid-cols-[1.1fr_1fr] items-center">
        <div>
          <h1 className="text-[2.6rem] md:text-[3.7rem] leading-[1.04]">
            Stand beside a family <em className="text-navy">facing the rarest fight</em>.
          </h1>
          <p className="mt-6 text-lg text-ink-soft leading-relaxed max-w-xl">
            Every fund here belongs to a family fighting a rare disease. Your gift goes straight to their fund, and you can
            see what it pays for, from research to therapies to the costs in between.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/funds" className="btn btn-primary">Find a family to support</Link>
            <Link href="/apply" className="btn btn-ghost">Start a fund for your family</Link>
          </div>
          <p className="mt-10 text-sm text-ink-soft max-w-md leading-relaxed border-l-2 border-teal/50 pl-4">
            Together our village has raised <strong className="text-ink">{formatCents(total._sum.amountCents ?? 0, { whole: true })}</strong> for{" "}
            {familyCount} {familyCount === 1 ? "family" : "families"}. Rare Village keeps none of it.
          </p>
        </div>
        {featured && (
          <Link href={`/f/${featured.slug}`} className="group block">
            <div className="relative">
              <FundCover imageId={featured.coverImageId} isLogo={featured.coverIsLogo} name={featured.beneficiaryName} className="aspect-[4/3.4] shadow-[0_30px_60px_-30px_rgba(43,37,48,0.35)]" />
              <div className="absolute -bottom-8 left-5 right-5 md:-left-8 md:right-10 rounded-2xl bg-white/95 backdrop-blur p-5 shadow-[0_20px_40px_-24px_rgba(43,37,48,0.4)]">
                <p className="font-serif text-lg font-semibold text-navy group-hover:text-teal">{featured.name}</p>
                {featured.tagline && <p className="mt-1 text-sm text-ink-soft leading-snug line-clamp-2">{featured.tagline}</p>}
                <div className="mt-3"><ProgressBar value={raised.get(featured.id) ?? 0} max={featured.goalCents} size="sm" /></div>
              </div>
            </div>
          </Link>
        )}
      </section>

      <section className="bg-white border-y border-line">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl">Families in our village</h2>
              <p className="mt-2 text-ink-soft">Each one is building hope, one gift and one milestone at a time.</p>
            </div>
            <Link href="/funds" className="hidden sm:inline text-sm font-semibold text-navy hover:underline">See all families</Link>
          </div>
          {funds.length === 0 ? (
            <p className="mt-10 text-ink-soft">The first family pages are on their way.</p>
          ) : (
            <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {funds.map((f) => <FundCard key={f.id} fund={f} raised={raised.get(f.id) ?? 0} />)}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 grid gap-12 md:grid-cols-[1fr_1.2fr] items-start">
        <div>
          <h2 className="text-3xl md:text-4xl leading-tight">You can see where every gift goes.</h2>
          <p className="mt-4 text-ink-soft leading-relaxed">
            Gifts are held in each family&rsquo;s fund at Rare Village, a 501(c)(3). When a family needs something, like a research
            invoice, a therapy bill or travel to a specialist, they send it to us and we pay it from their fund. Each payment is
            listed on their page.
          </p>
          <Link href="/how-it-works" className="mt-6 inline-block text-sm font-semibold text-navy hover:underline">How it works</Link>
        </div>
        <div className="card p-2">
          <p className="px-4 pt-3 pb-2 text-sm text-ink-soft">Recently paid from family funds</p>
          {recentPaid.length === 0 ? (
            <p className="px-4 pb-4 text-sm text-ink-faint">Payments will appear here as they&rsquo;re made.</p>
          ) : (
            <ul className="divide-y divide-sand">
              {recentPaid.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="font-semibold">{d.category}</p>
                    <Link href={`/f/${d.fund.slug}`} className="text-sm text-ink-soft hover:text-navy truncate block">{d.fund.name}</Link>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold">{formatCents(d.amountCents, { whole: true })}</p>
                    <p className="text-xs text-ink-faint">{d.paidAt && formatDate(d.paidAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="rounded-[28px] bg-navy text-white px-8 py-12 md:px-14 md:py-14 grid gap-8 md:grid-cols-[1.5fr_1fr] items-center">
          <div>
            <h2 className="text-3xl md:text-4xl text-white">Just got a diagnosis no one has heard of?</h2>
            <p className="mt-4 text-white/80 leading-relaxed max-w-xl">
              Rare Village can be your family's fiscal sponsor. You get a fundraising page, tax-deductible giving for your
              donors, and someone on our team to help with the paperwork.
            </p>
          </div>
          <div className="md:text-right">
            <Link href="/apply" className="btn bg-white text-navy hover:bg-navy-soft">Apply for a fund</Link>
          </div>
        </div>
      </section>
    </>
  );
}
