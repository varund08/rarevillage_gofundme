import { requireFundAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { fundTotals } from "@/lib/funds";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageTitle } from "@/components/PortalShell";

export const metadata = { title: "Statement" };

const TYPE_LABEL = { DONATION: "Gift", DISBURSEMENT: "Payment", REFUND: "Refund", ADJUSTMENT: "Adjustment" } as const;

export default async function StatementPage({ params }: { params: Promise<{ fundId: string }> }) {
  const { fundId } = await params;
  await requireFundAccess(fundId);
  const [entries, totals] = await Promise.all([
    db.ledgerEntry.findMany({ where: { fundId }, orderBy: { createdAt: "asc" } }),
    fundTotals(fundId),
  ]);
  let running = 0;
  const rows = entries.map((e) => ({ ...e, balance: (running += e.amountCents) })).reverse();

  return (
    <>
      <PageTitle
        title="Statement"
        sub={<>Every dollar in and out of your fund. Current balance: <strong className="text-ink">{formatCents(totals.balanceCents)}</strong></>}
        action={<a href={`/api/export/statement?fundId=${fundId}`} className="btn btn-ghost btn-sm">Download spreadsheet</a>}
      />
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Date</th><th>Type</th><th>Description</th><th className="!text-right">Amount</th><th className="!text-right">Balance</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="text-ink-soft">Nothing yet.</td></tr>}
            {rows.map((e) => (
              <tr key={e.id}>
                <td className="whitespace-nowrap">{formatDate(e.createdAt)}</td>
                <td>{TYPE_LABEL[e.type]}</td>
                <td>{e.description}</td>
                <td className={`text-right whitespace-nowrap font-semibold ${e.amountCents >= 0 ? "text-teal" : ""}`}>
                  {e.amountCents >= 0 ? "+" : "−"}{formatCents(Math.abs(e.amountCents))}
                </td>
                <td className="text-right whitespace-nowrap text-ink-soft">{formatCents(e.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
