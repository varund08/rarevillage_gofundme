import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { fundTotals } from "@/lib/funds";
import { formatCents } from "@/lib/money";
import { formatDate, timeAgo } from "@/lib/utils";
import { FundCover } from "@/components/FundCover";
import { RaisedLine } from "@/components/Progress";
import { ShareButton } from "@/components/ShareButton";
import { appUrl } from "@/lib/stripe";
import { ContactForm } from "./ContactForm";

export const dynamic = "force-dynamic";

async function loadFund(slug: string) {
  const fund = await db.fund.findUnique({
    where: { slug },
    include: {
      milestones: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
      updates: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
  if (!fund) return null;
  if (!fund.published) {
    // Unpublished pages are only visible to the family and staff (preview).
    const user = await currentUser();
    if (!user) return null;
    if (user.role !== "ADMIN") {
      const m = await db.fundMember.findUnique({ where: { userId_fundId: { userId: user.id, fundId: fund.id } } });
      if (!m) return null;
    }
  }
  return fund;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const fund = await db.fund.findUnique({ where: { slug: (await params).slug }, select: { name: true, tagline: true, published: true } });
  if (!fund?.published) return { title: "Fund" };
  return { title: fund.name, description: fund.tagline };
}

export default async function FundPage({ params }: { params: Promise<{ slug: string }> }) {
  const fund = await loadFund((await params).slug);
  if (!fund) notFound();

  const [totals, gifts, paidByCategory] = await Promise.all([
    fundTotals(fund.id),
    db.donation.findMany({
      where: { fundId: fund.id, status: "SUCCEEDED" },
      orderBy: { completedAt: "desc" },
      take: 8,
      select: { id: true, donorName: true, isAnonymous: true, amountCents: true, message: true, inHonorOf: true, completedAt: true },
    }),
    db.disbursement.groupBy({ by: ["category"], where: { fundId: fund.id, status: "PAID" }, _sum: { amountCents: true } }),
  ]);

  const open = fund.status === "ACTIVE";
  const pageUrl = `${appUrl()}/f/${fund.slug}`;

  const header = (
    <div>
      {fund.diagnosis && <p className="eyebrow">{fund.diagnosis}</p>}
      <h1 className="mt-3 text-4xl md:text-[3.1rem] leading-[1.08]">{fund.name}</h1>
      {fund.tagline && <p className="mt-4 text-lg text-ink-soft leading-relaxed max-w-2xl">{fund.tagline}</p>}
      {fund.location && <p className="mt-3 text-sm text-ink-faint">{fund.location}</p>}
    </div>
  );

  const story = !fund.story ? (
    <section>
      <h2 className="text-2xl">Our story</h2>
      <p className="mt-3 text-ink-soft leading-relaxed">
        This family is still writing their story for this page. Every gift goes to {fund.name}, held by Rare Village Foundation.
      </p>
    </section>
  ) : (
    <section>
      <h2 className="text-2xl">Our story</h2>
      <div className="prose-story mt-4 text-[1.05rem] text-ink/90">
        {fund.story.split(/\n{2,}/).filter((p, i) => !(i === 0 && p.trim() === fund.tagline.trim())).map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </section>
  );

  const milestones = fund.milestones.length > 0 && (
    <section>
      <h2 className="text-2xl">Milestones</h2>
      <p className="mt-1 text-sm text-ink-soft">What each stage of support makes possible.</p>
      <ol className="mt-6 space-y-0">
        {fund.milestones.map((m, i) => {
          const done = !!m.reachedAt || (m.targetCents > 0 && totals.raisedCents >= m.targetCents);
          return (
            <li key={m.id} className="relative pl-10 pb-7 last:pb-0">
              {i < fund.milestones.length - 1 && <span className="absolute left-[11px] top-6 bottom-0 w-px bg-line" aria-hidden />}
              <span
                className={`absolute left-0 top-0.5 h-6 w-6 rounded-full border-2 flex items-center justify-center text-[11px] font-bold ${
                  done ? "bg-teal border-teal text-white" : "bg-white border-line text-ink-faint"
                }`}
                aria-hidden
              >
                {done ? "✓" : i + 1}
              </span>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="font-sans text-base font-semibold">{m.title}</h3>
                {m.targetCents > 0 && <span className="text-sm text-ink-faint">{formatCents(m.targetCents, { whole: true })}</span>}
              </div>
              {m.description && <p className="mt-1 text-ink-soft leading-relaxed text-[0.95rem]">{m.description}</p>}
              {done && <p className="mt-1 text-xs font-semibold text-teal">Reached{m.reachedAt ? ` ${formatDate(m.reachedAt)}` : ""}</p>}
            </li>
          );
        })}
      </ol>
    </section>
  );

  const research = fund.researchPartner && (
    <section className="rounded-[var(--radius-card)] bg-navy-soft p-6">
      <p className="eyebrow !text-navy">Research partner</p>
      <p className="mt-2 font-serif text-xl">This fund supports work with {fund.researchPartner}.</p>
      <p className="mt-2 text-sm text-ink-soft leading-relaxed">
        Gifts here help pay for the research project the family is pursuing with their partner. Milestones are updated as the work moves
        forward.
      </p>
      {fund.researchUrl && (
        <a href={fund.researchUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-navy hover:underline">
          Learn about the partnership →
        </a>
      )}
    </section>
  );

  const whereItGoes = (
    <section>
      <h2 className="text-2xl">Where gifts have gone</h2>
      {totals.spentCents === 0 ? (
        <p className="mt-3 text-ink-soft">No payments have been made from this fund yet. Each payment will be listed here when it's made.</p>
      ) : (
        <div className="mt-5 card divide-y divide-sand">
          {paidByCategory
            .sort((a, b) => (b._sum.amountCents ?? 0) - (a._sum.amountCents ?? 0))
            .map((c) => (
              <div key={c.category} className="flex justify-between px-5 py-3.5 text-[0.95rem]">
                <span>{c.category}</span>
                <span className="font-semibold">{formatCents(c._sum.amountCents ?? 0)}</span>
              </div>
            ))}
          <div className="flex justify-between px-5 py-3.5 text-sm text-ink-soft bg-cream/60 rounded-b-[var(--radius-card)]">
            <span>Available for what comes next</span>
            <span className="font-semibold text-ink">{formatCents(totals.balanceCents)}</span>
          </div>
        </div>
      )}
    </section>
  );

  const updates = fund.updates.length > 0 && (
    <section>
      <h2 className="text-2xl">Updates from the family</h2>
      <div className="mt-5 space-y-6">
        {fund.updates.map((u) => (
          <article key={u.id} className="border-l-2 border-teal/40 pl-5">
            <p className="text-xs text-ink-faint">{formatDate(u.createdAt, "long")}</p>
            <h3 className="mt-1 font-sans font-semibold">{u.title}</h3>
            <div className="prose-story mt-2 text-ink-soft">{u.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>
          </article>
        ))}
      </div>
    </section>
  );

  const supporters = gifts.length > 0 && (
    <section>
      <h2 className="text-2xl">Words of support</h2>
      <ul className="mt-5 space-y-5">
        {gifts.map((g) => (
          <li key={g.id} className="flex gap-4">
            <span className="mt-0.5 h-9 w-9 shrink-0 rounded-full bg-teal-soft text-teal-dark flex items-center justify-center font-semibold text-sm" aria-hidden>
              {g.isAnonymous ? "♡" : g.donorName[0]?.toUpperCase()}
            </span>
            <div>
              <p className="text-[0.95rem]">
                <span className="font-semibold">{g.isAnonymous ? "Anonymous" : g.donorName}</span>
                <span className="text-ink-faint"> · {formatCents(g.amountCents, { whole: true })} · {g.completedAt ? timeAgo(g.completedAt) : ""}</span>
              </p>
              {g.inHonorOf && <p className="text-sm text-ink-soft italic">In honor of {g.inHonorOf}</p>}
              {g.message && <p className="mt-1 text-ink-soft leading-relaxed">{g.message}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );

  const contact = fund.status !== "CLOSED" && (
    <section id="contact" className="scroll-mt-24">
      <h2 className="text-2xl">Send a message</h2>
      <p className="mt-1 mb-5 text-sm text-ink-soft">Have a question about {fund.name}, or want to offer help? Your message goes straight to the family.</p>
      <div className="card p-5 md:p-6"><ContactForm fundId={fund.id} fundName={fund.name} /></div>
    </section>
  );

  const donateBox = (
    <aside className="card p-6 md:sticky md:top-24">
      <RaisedLine raised={totals.raisedCents} goal={fund.goalCents} donors={totals.donorCount} />
      <div className="mt-6 space-y-2.5">
        {open ? (
          <Link href={`/f/${fund.slug}/donate`} className="btn btn-primary w-full text-base py-3">Donate to this fund</Link>
        ) : (
          <p className="rounded-xl bg-sand px-4 py-3 text-sm text-ink-soft">This fund isn&rsquo;t accepting gifts right now.</p>
        )}
        <ShareButton url={pageUrl} title={fund.name} />
        {fund.status !== "CLOSED" && (
          <a href="#contact" className="block text-center text-sm font-semibold text-navy hover:underline pt-1">Contact this fund</a>
        )}
      </div>
      <p className="mt-5 text-xs text-ink-faint leading-relaxed">
        Gifts are made to Rare Village Foundation, a 501(c)(3), for {fund.name}, and are tax-deductible as allowed by law.
      </p>
    </aside>
  );

  const preview = !fund.published && (
    <div className="bg-honey-soft text-honey text-sm text-center py-2.5 font-semibold">
      Preview: only your family and Rare Village staff can see this page until it&rsquo;s published.
    </div>
  );

  if (fund.template === "SIMPLE") {
    return (
      <>
        {preview}
        <div className="mx-auto max-w-4xl px-5 py-12">
          <div className="grid gap-8 md:grid-cols-[220px_1fr] items-start">
            <FundCover imageId={fund.coverImageId} isLogo={fund.coverIsLogo} name={fund.beneficiaryName} className="aspect-square" />
            {header}
          </div>
          <div className="mt-8 md:hidden">{donateBox}</div>
          <div className="mt-12 grid gap-10 md:grid-cols-[1fr_300px]">
            <div className="space-y-12">{story}{research}{milestones}{whereItGoes}{updates}{supporters}{contact}</div>
            <div className="hidden md:block">{donateBox}</div>
          </div>
        </div>
      </>
    );
  }

  if (fund.template === "JOURNEY") {
    return (
      <>
        {preview}
        <div className="mx-auto max-w-6xl px-5 py-12">
          {header}
          <div className="mt-8 md:hidden">{donateBox}</div>
          <div className="mt-10 grid gap-10 md:grid-cols-[1fr_340px]">
            <div className="space-y-12">
              <FundCover imageId={fund.coverImageId} isLogo={fund.coverIsLogo} name={fund.beneficiaryName} className={fund.coverIsLogo ? "aspect-[2/1]" : "aspect-[16/9]"} />
              {research}
              {milestones}
              {story}
              {whereItGoes}
              {updates}
              {supporters}
              {contact}
            </div>
            <div className="hidden md:block">{donateBox}</div>
          </div>
        </div>
      </>
    );
  }

  // STORY (default)
  return (
    <>
      {preview}
      <div className="mx-auto max-w-6xl px-5 pt-8">
        <FundCover imageId={fund.coverImageId} isLogo={fund.coverIsLogo} name={fund.beneficiaryName} className={fund.coverIsLogo ? "aspect-[2/1] md:aspect-[4/1]" : "aspect-[16/9] md:aspect-[21/9]"} />
      </div>
      <div className="mx-auto max-w-6xl px-5 py-12 grid gap-10 md:grid-cols-[1fr_340px]">
        <div className="space-y-12">
          {header}
          <div className="md:hidden">{donateBox}</div>
          {story}
          {research}
          {milestones}
          {whereItGoes}
          {updates}
          {supporters}
          {contact}
        </div>
        <div className="hidden md:block">{donateBox}</div>
      </div>
    </>
  );
}
