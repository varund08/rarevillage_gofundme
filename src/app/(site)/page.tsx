import Link from "next/link";
import { db } from "@/lib/db";
import { raisedByFund } from "@/lib/funds";
import { FundCard } from "@/components/FundCard";
import { formatCents } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function Home() {
  const funds = await db.fund.findMany({
    where: { published: true, status: { not: "CLOSED" } },
    orderBy: { updatedAt: "desc" },
    take: 6,
  });
  const raised = await raisedByFund(funds.map((f) => f.id));
  const total = await db.ledgerEntry.aggregate({ where: { type: { in: ["DONATION", "REFUND"] } }, _sum: { amountCents: true } });
  const familyCount = await db.fund.count({ where: { published: true } });

  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pt-16 pb-20 md:pt-24 grid gap-12 md:grid-cols-[1.15fr_1fr] items-center">
        <div>
          <p className="eyebrow">Rare Village Giving</p>
          <h1 className="mt-4 text-[2.6rem] md:text-[3.6rem] leading-[1.05]">
            Stand beside a family <em className="text-plum">facing the rarest fight</em>.
          </h1>
          <p className="mt-6 text-lg text-ink-soft leading-relaxed max-w-xl">
            Every fund here belongs to a family living with a rare diagnosis. Your gift goes straight to their fund. You can
            see what it pays for, from research to therapies to the costs in between.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/funds" className="btn btn-primary">Find a family to support</Link>
            <Link href="/apply" className="btn btn-ghost">Start a fund for your family</Link>
          </div>
        </div>
        <div className="relative">
          <div className="card p-7 md:p-8">
            <p className="text-sm text-ink-soft">Raised together by our village</p>
            <p className="mt-1 font-serif text-5xl">{formatCents(total._sum.amountCents ?? 0, { whole: true })}</p>
            <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl bg-sand/70 p-4">
                <p className="font-serif text-2xl">{familyCount}</p>
                <p className="text-ink-soft">families with a fund</p>
              </div>
              <div className="rounded-xl bg-sage-soft p-4">
                <p className="font-serif text-2xl text-sage">100%</p>
                <p className="text-ink-soft">of each gift reaches the fund</p>
              </div>
            </div>
            <p className="mt-6 text-sm text-ink-soft leading-relaxed">
              Families can sign in at any hour and see their balance, every gift and every paid invoice.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white border-y border-line">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl">Families in our village</h2>
              <p className="mt-2 text-ink-soft">Each one is building hope, one gift and one milestone at a time.</p>
            </div>
            <Link href="/funds" className="hidden sm:inline text-sm font-semibold text-plum hover:underline">See all families</Link>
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

      <section className="mx-auto max-w-6xl px-5 py-20 grid gap-12 md:grid-cols-3">
        {[
          ["Your gift goes to one family", "Each gift is held in that family's fund at Rare Village, a 501(c)(3). You get a tax receipt right away."],
          ["Families decide what it's for", "Research, specialist visits, equipment, travel to clinical trials. Families send in invoices and we pay them directly."],
          ["Nothing is hidden", "Every payment is recorded. Families, and you on their page, can see what's been raised and what it has paid for."],
        ].map(([title, body], i) => (
          <div key={title}>
            <p className="font-serif text-4xl text-coral/80">{i + 1}</p>
            <h3 className="mt-3 text-xl">{title}</h3>
            <p className="mt-2 text-ink-soft leading-relaxed">{body}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="rounded-[28px] bg-plum text-white px-8 py-12 md:px-14 md:py-14 grid gap-8 md:grid-cols-[1.5fr_1fr] items-center">
          <div>
            <h2 className="text-3xl md:text-4xl">Just got a diagnosis no one has heard of?</h2>
            <p className="mt-4 text-white/80 leading-relaxed max-w-xl">
              Rare Village can be your family's fiscal sponsor. You get a fundraising page, tax-deductible giving for your
              donors, and someone on our team to help with the paperwork.
            </p>
          </div>
          <div className="md:text-right">
            <Link href="/apply" className="btn bg-white text-plum hover:bg-plum-soft">Apply for a fund</Link>
          </div>
        </div>
      </section>
    </>
  );
}
