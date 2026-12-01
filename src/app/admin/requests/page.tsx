import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageTitle } from "@/components/PortalShell";
import { StatusPill } from "@/components/StatusPill";
import { approveRequest } from "../actions";
import { DeclineRequestForm, MarkPaidForm } from "../AdminForms";

export const metadata = { title: "Invoices to pay" };

const TABS = [["open", "Open"], ["PAID", "Paid"], ["DECLINED", "Declined"]] as const;

export default async function AdminRequests({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = (await searchParams).tab ?? "open";
  const where: Prisma.DisbursementWhereInput =
    tab === "PAID" || tab === "DECLINED" ? { status: tab } : { status: { in: ["SUBMITTED", "APPROVED"] } };
  const items = await db.disbursement.findMany({
    where,
    orderBy: tab === "open" ? { createdAt: "asc" } : { updatedAt: "desc" },
    include: { fund: true, submittedBy: { select: { name: true } }, documents: { select: { id: true, filename: true } } },
    take: 200,
  });

  return (
    <>
      <PageTitle title="Invoices & reimbursements" sub="Approve first, then mark paid when the check or transfer goes out. Paying takes the amount out of the fund." />
      <div className="mb-6 flex gap-2">
        {TABS.map(([v, label]) => (
          <Link key={v} href={`/admin/requests?tab=${v}`} className={`btn btn-sm ${tab === v ? "btn-plum" : "btn-ghost"}`}>{label}</Link>
        ))}
      </div>
      {items.length === 0 && <div className="card p-8 text-ink-soft">Nothing here. You&rsquo;re all caught up.</div>}
      <div className="space-y-4">
        {items.map((d) => (
          <article key={d.id} className="card p-5 grid gap-5 lg:grid-cols-[1fr_320px]">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusPill status={d.status} />
                <span className="text-xs text-ink-faint">{d.type === "INVOICE" ? "Invoice" : "Reimbursement"} · {d.category} · submitted {formatDate(d.createdAt)} by {d.submittedBy.name}</span>
              </div>
              <p className="mt-2 text-lg"><span className="font-semibold">{formatCents(d.amountCents)}</span> to {d.payee}</p>
              <p className="text-sm">From <Link href={`/admin/funds/${d.fundId}`} className="text-plum font-semibold hover:underline">{d.fund.name}</Link></p>
              <p className="mt-2 text-sm text-ink-soft whitespace-pre-line">{d.description}</p>
              <div className="mt-2 text-xs text-ink-faint space-x-3">
                {d.invoiceNumber && <span>Invoice #{d.invoiceNumber}</span>}
                {d.dueDate && <span>Due {formatDate(d.dueDate)}</span>}
                {d.paymentRef && <span>Ref {d.paymentRef}</span>}
                {d.documents.map((f) => <a key={f.id} href={`/api/files/${f.id}`} target="_blank" className="text-plum font-semibold hover:underline">{f.filename}</a>)}
              </div>
              {d.reviewNote && <p className="mt-2 text-sm text-coral-dark">{d.reviewNote}</p>}
            </div>
            <div className="flex flex-col gap-3 lg:border-l lg:border-sand lg:pl-5">
              {d.status === "SUBMITTED" && (
                <div className="flex flex-wrap gap-2">
                  <form action={approveRequest.bind(null, d.id)}><button className="btn btn-plum btn-sm">Approve</button></form>
                  <DeclineRequestForm id={d.id} />
                </div>
              )}
              {d.status === "APPROVED" && (<><MarkPaidForm id={d.id} /><DeclineRequestForm id={d.id} /></>)}
              {d.status === "PAID" && <p className="text-sm text-sage">Paid {d.paidAt && formatDate(d.paidAt)}</p>}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
