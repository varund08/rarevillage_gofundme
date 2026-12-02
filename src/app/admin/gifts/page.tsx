import Link from "next/link";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageTitle } from "@/components/PortalShell";
import { StatusPill } from "@/components/StatusPill";
import { adminResendReceipt } from "../actions";

export const metadata = { title: "All gifts" };

export default async function AdminGifts() {
  const gifts = await db.donation.findMany({ where: { status: { not: "PENDING" } }, orderBy: { createdAt: "desc" }, include: { fund: true }, take: 300 });
  return (
    <>
      <PageTitle title="All gifts" sub="The most recent 300. Download the spreadsheet for everything." action={<a href="/api/export/gifts" className="btn btn-ghost btn-sm">Download spreadsheet</a>} />
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Date</th><th>Donor</th><th>Fund</th><th className="!text-right">Gift</th><th className="!text-right">Fees covered</th><th>Receipt</th><th>Status</th><th>Email</th></tr></thead>
          <tbody>
            {gifts.map((g) => (
              <tr key={g.id}>
                <td className="whitespace-nowrap">{formatDate(g.completedAt ?? g.createdAt)}</td>
                <td><p className="font-semibold">{g.donorName}</p><p className="text-xs text-ink-faint">{g.donorEmail}</p></td>
                <td><Link href={`/admin/funds/${g.fundId}`} className="text-navy hover:underline">{g.fund.name}</Link></td>
                <td className="text-right font-semibold">{formatCents(g.amountCents)}</td>
                <td className="text-right text-ink-soft">{formatCents(g.coverFeeCents)}</td>
                <td className="text-xs text-ink-soft">{g.receiptNumber}</td>
                <td><StatusPill status={g.status} /></td>
                <td className="whitespace-nowrap">
                  {g.status === "SUCCEEDED" && g.donorEmail && (
                    <form action={adminResendReceipt.bind(null, g.id)}>
                      <button className="btn btn-ghost btn-sm">{g.receiptSentAt ? "Resend receipt" : "Send receipt"}</button>
                    </form>
                  )}
                  {g.receiptSentAt && <p className="text-[0.7rem] text-ink-faint mt-1">Last sent {formatDate(g.receiptSentAt)}</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
