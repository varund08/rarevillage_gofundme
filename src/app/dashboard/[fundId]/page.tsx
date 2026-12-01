import Link from "next/link";
import { notFound } from "next/navigation";
import { requireFundAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { fundTotals } from "@/lib/funds";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageTitle, Stat } from "@/components/PortalShell";
import { StatusPill } from "@/components/StatusPill";
import { ProgressBar } from "@/components/Progress";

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
            <Link href={`/dashboard/${fundId}/requests`} className="btn btn-plum btn-sm">Submit an invoice</Link>
          </div>
        }
      />

      {!fund.published && (
        <div className="mb-6 rounded-xl bg-honey-soft px-5 py-4 text-sm">
          Your fundraising page isn&rsquo;t public yet. <Link href={`/dashboard/${fundId}/page-editor`} className="font-semibold underline">Finish and publish it</Link> when you&rsquo;re ready.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Available now" value={formatCents(t.balanceCents)} tone="sage" hint={t.pendingCents ? `${formatCents(t.pendingCents)} waiting to be paid` : "Nothing waiting to be paid"} />
        <Stat label="Total raised" value={formatCents(t.raisedCents)} hint={`${t.donorCount} gifts`} />
        <Stat label="Paid out" value={formatCents(t.spentCents)} tone="plum" hint="Invoices & reimbursements" />
        <Stat label="In review" value={String(open.length)} tone="honey" hint={open.length === 1 ? "request" : "requests"} />
      </div>

      {fund.goalCents > 0 && (
        <div className="card mt-4 p-5">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-ink-soft">Toward your {formatCents(fund.goalCents, { whole: true })} goal</span>
            <span className="font-semibold">{Math.round((t.raisedCents / fund.goalCents) * 100)}%</span>
          </div>
          <ProgressBar value={t.raisedCents} max={fund.goalCents} />
        </div>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl">Recent activity</h2>
            <Link href={`/dashboard/${fundId}/statement`} className="text-sm font-semibold text-plum hover:underline">Full statement</Link>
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
                    <span className={`shrink-0 font-semibold ${e.amountCents >= 0 ? "text-sage" : "text-ink"}`}>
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
