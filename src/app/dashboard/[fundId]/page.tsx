import Link from "next/link";
import { notFound } from "next/navigation";
import { requireFundAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { fundTotals } from "@/lib/funds";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageTitle } from "@/components/PortalShell";
import { StatusPill } from "@/components/StatusPill";

export default async function FundOverview({ params }: { params: Promise<{ fundId: string }> }) {
  const { fundId } = await params;
  await requireFundAccess(fundId);
  const fund = await db.fund.findUnique({ where: { id: fundId } });
  if (!fund) notFound();

  const [t, activity, open] = await Promise.all([
    fundTotals(fundId),
    db.ledgerEntry.findMany({ where: { fundId }, orderBy: { createdAt: "desc" }, take: 8 }),
    db.disbursement.findMany({ where: { fundId, status: { in: ["SUBMITTED", "APPROVED"] } }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <>
      <PageTitle
        title={fund.name}
        sub={<>Updated live. Last checked {new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}.</>}
        action={
          <div className="flex gap-2">
            <Link href={`/f/${fund.slug}`} className="btn btn-ghost btn-sm">View page</Link>
            <Link href={`/dashboard/${fundId}/requests`} className="btn btn-navy btn-sm">Submit an invoice</Link>
          </div>
        }
      />

      {!fund.published && (
        <div className="mb-6 rounded-xl bg-honey-soft px-5 py-4 text-sm">
          Your fundraising page isn&rsquo;t public yet. <Link href={`/dashboard/${fundId}/page-editor`} className="font-semibold underline">Finish and publish it</Link> when you&rsquo;re ready.
        </div>
      )}

      <section className="card p-6 md:p-8 grid gap-8 md:grid-cols-[1fr_1.25fr] items-center">
        <div>
          <p className="text-ink-soft">Available in your fund right now</p>
          <p className="mt-1 font-serif text-5xl md:text-6xl text-teal leading-none">{formatCents(t.balanceCents)}</p>
          <p className="mt-4 text-sm text-ink-soft leading-relaxed max-w-sm">
            Of the {formatCents(t.raisedCents)} raised from {t.donorCount} {t.donorCount === 1 ? "gift" : "gifts"},{" "}
            {formatCents(t.spentCents)} has been paid out
            {t.pendingCents > 0 ? <>, and {formatCents(t.pendingCents)} is waiting on review</> : null}.
          </p>
        </div>
        <div>
          {(() => {
            const total = Math.max(t.raisedCents + Math.max(t.adjustmentsCents, 0), 1);
            const avail = Math.max(t.balanceCents - t.pendingCents, 0);
            const parts = [
              { label: "Paid out", cents: t.spentCents, color: "bg-navy" },
              { label: "Waiting on review", cents: Math.min(t.pendingCents, Math.max(t.balanceCents, 0)), color: "bg-honey" },
              { label: "Free to use", cents: avail, color: "bg-teal" },
            ];
            return (
              <>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-sand" aria-hidden>
                  {parts.map((p) => p.cents > 0 && <div key={p.label} className={p.color} style={{ width: `${(p.cents / total) * 100}%` }} />)}
                </div>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {parts.map((p) => (
                    <li key={p.label} className="flex items-center justify-between gap-4">
                      <span className="flex items-center gap-2.5 text-ink-soft"><span className={`h-2.5 w-2.5 rounded-full ${p.color}`} />{p.label}</span>
                      <span className="font-semibold">{formatCents(p.cents)}</span>
                    </li>
                  ))}
                </ul>
              </>
            );
          })()}
          {fund.goalCents > 0 && (
            <p className="mt-5 pt-4 border-t border-sand text-sm text-ink-soft">
              {Math.round((t.raisedCents / fund.goalCents) * 100)}% of your {formatCents(fund.goalCents, { whole: true })} goal
            </p>
          )}
        </div>
      </section>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl">Recent activity</h2>
            <Link href={`/dashboard/${fundId}/statement`} className="text-sm font-semibold text-navy hover:underline">Full statement</Link>
          </div>
          <div className="card mt-4">
            {activity.length === 0 ? (
              <p className="p-6 text-ink-soft text-sm">No activity yet. Gifts and payments will show up here as they happen.</p>
            ) : (
              <ul className="divide-y divide-sand">
                {activity.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-[0.95rem]">{e.description}</p>
                      <p className="text-xs text-ink-faint">{formatDate(e.createdAt)}</p>
                    </div>
                    <span className={`shrink-0 font-semibold ${e.amountCents >= 0 ? "text-teal" : "text-ink"}`}>
                      {e.amountCents >= 0 ? "+" : "−"}{formatCents(Math.abs(e.amountCents))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
        <section>
          <h2 className="text-xl">Waiting on Rare Village</h2>
          <div className="card mt-4">
            {open.length === 0 ? (
              <p className="p-6 text-ink-soft text-sm">Nothing pending. Every request has been handled.</p>
            ) : (
              <ul className="divide-y divide-sand">
                {open.map((d) => (
                  <li key={d.id} className="px-5 py-3.5">
                    <div className="flex justify-between gap-3">
                      <p className="font-semibold text-[0.95rem] truncate">{d.payee}</p>
                      <p className="font-semibold">{formatCents(d.amountCents)}</p>
                    </div>
                    <div className="mt-1 flex justify-between gap-3 text-xs text-ink-faint">
                      <span>{d.type === "INVOICE" ? "Invoice" : "Reimbursement"} · {formatDate(d.createdAt)}</span>
                      <StatusPill status={d.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
