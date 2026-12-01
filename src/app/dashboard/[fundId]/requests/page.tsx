import { requireFundAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageTitle } from "@/components/PortalShell";
import { StatusPill } from "@/components/StatusPill";
import { RequestForm } from "./RequestForm";

export const metadata = { title: "Invoices & reimbursements" };

export default async function RequestsPage({ params }: { params: Promise<{ fundId: string }> }) {
  const { fundId } = await params;
  await requireFundAccess(fundId);
  const items = await db.disbursement.findMany({
    where: { fundId },
    orderBy: { createdAt: "desc" },
    include: { documents: { select: { id: true, filename: true } } },
  });

  return (
    <>
      <PageTitle title="Invoices & reimbursements" sub="Send us a bill to pay, or a receipt to be paid back. You'll see each step here." />
      <div className="grid gap-10 xl:grid-cols-[1fr_420px] items-start">
        <section className="order-2 xl:order-1">
          {items.length === 0 ? (
            <div className="card p-8 text-ink-soft">Nothing submitted yet. Your first invoice will show up here.</div>
          ) : (
            <div className="card overflow-x-auto">
              <table className="table">
                <thead><tr><th>Submitted</th><th>Paid to</th><th>Amount</th><th>Status</th><th>File</th></tr></thead>
                <tbody>
                  {items.map((d) => (
                    <tr key={d.id}>
                      <td className="whitespace-nowrap">{formatDate(d.createdAt)}</td>
                      <td>
                        <p className="font-semibold">{d.payee}</p>
                        <p className="text-xs text-ink-faint">{d.type === "INVOICE" ? "Invoice" : "Reimbursement"} · {d.category}</p>
                        {d.status === "PAID" && d.paidAt && <p className="text-xs text-sage mt-0.5">Paid {formatDate(d.paidAt)}{d.paymentRef ? ` · ref ${d.paymentRef}` : ""}</p>}
                        {d.status === "DECLINED" && d.reviewNote && <p className="text-xs text-coral-dark mt-0.5">{d.reviewNote}</p>}
                      </td>
                      <td className="whitespace-nowrap font-semibold">{formatCents(d.amountCents)}</td>
                      <td><StatusPill status={d.status} /></td>
                      <td>{d.documents.map((f) => <a key={f.id} href={`/api/files/${f.id}`} target="_blank" className="text-plum hover:underline text-xs">View</a>)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="card p-6 order-1 xl:order-2">
          <h2 className="text-xl mb-4">New request</h2>
          <RequestForm fundId={fundId} />
        </section>
      </div>
    </>
  );
}
