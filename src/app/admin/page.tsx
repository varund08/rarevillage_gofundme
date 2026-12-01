import Link from "next/link";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { PageTitle, Stat } from "@/components/PortalShell";

export default async function AdminHome() {
  const yearStart = new Date(new Date().getFullYear(), 0, 1);
  const [allTime, ytd, held, pending, approvedToPay, apps, funds] = await Promise.all([
    db.ledgerEntry.aggregate({ where: { type: { in: ["DONATION", "REFUND"] } }, _sum: { amountCents: true } }),
    db.ledgerEntry.aggregate({ where: { type: { in: ["DONATION", "REFUND"] }, createdAt: { gte: yearStart } }, _sum: { amountCents: true } }),
    db.ledgerEntry.aggregate({ _sum: { amountCents: true } }),
    db.disbursement.aggregate({ where: { status: "SUBMITTED" }, _sum: { amountCents: true }, _count: true }),
    db.disbursement.aggregate({ where: { status: "APPROVED" }, _sum: { amountCents: true }, _count: true }),
    db.application.count({ where: { status: "SUBMITTED" } }),
    db.fund.count({ where: { status: { not: "CLOSED" } } }),
  ]);

  return (
    <>
      <PageTitle title="Overview" sub="All funds at a glance." action={
        <div className="flex gap-2">
          <a className="btn btn-ghost btn-sm" href="/api/export/statement">Export all transactions</a>
          <a className="btn btn-ghost btn-sm" href="/api/export/requests">Export all requests</a>
        </div>
      } />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Raised all time" value={formatCents(allTime._sum.amountCents ?? 0, { whole: true })} />
        <Stat label={`Raised in ${new Date().getFullYear()}`} value={formatCents(ytd._sum.amountCents ?? 0, { whole: true })} tone="plum" />
        <Stat label="Held across all funds" value={formatCents(held._sum.amountCents ?? 0, { whole: true })} tone="sage" hint={`${funds} open funds`} />
        <Stat label="Approved, waiting to pay" value={formatCents(approvedToPay._sum.amountCents ?? 0)} tone="honey" hint={`${approvedToPay._count} requests`} />
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Link href="/admin/requests" className="card p-6 hover:border-ink-faint">
          <p className="text-sm text-ink-soft">New invoices &amp; reimbursements</p>
          <p className="mt-1 font-serif text-3xl">{pending._count}</p>
          <p className="mt-1 text-sm text-ink-soft">{formatCents(pending._sum.amountCents ?? 0)} to review</p>
        </Link>
        <Link href="/admin/applications" className="card p-6 hover:border-ink-faint">
          <p className="text-sm text-ink-soft">Applications waiting</p>
          <p className="mt-1 font-serif text-3xl">{apps}</p>
          <p className="mt-1 text-sm text-ink-soft">Signed and ready for review</p>
        </Link>
      </div>
    </>
  );
}
