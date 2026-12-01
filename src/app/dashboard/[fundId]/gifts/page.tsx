import { requireFundAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageTitle } from "@/components/PortalShell";

export const metadata = { title: "Gifts" };

export default async function GiftsPage({ params }: { params: Promise<{ fundId: string }> }) {
  const { fundId } = await params;
  await requireFundAccess(fundId);
  const gifts = await db.donation.findMany({ where: { fundId, status: "SUCCEEDED" }, orderBy: { completedAt: "desc" }, take: 500 });

  return (
    <>
      <PageTitle
        title="Gifts"
        sub="Everyone who has given to your fund. Anonymous donors are hidden on your public page but shown here so you can thank them."
        action={<a href={`/api/export/gifts?fundId=${fundId}`} className="btn btn-ghost btn-sm">Download spreadsheet</a>}
      />
      {gifts.length === 0 ? (
        <div className="card p-8 text-ink-soft">No gifts yet. Share your page to get started. Your first gift will show up here right away.</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>Date</th><th>From</th><th>Gift</th><th>Note</th></tr></thead>
            <tbody>
              {gifts.map((g) => (
                <tr key={g.id}>
                  <td className="whitespace-nowrap">{formatDate(g.completedAt ?? g.createdAt)}</td>
                  <td>
                    <p className="font-semibold">{g.donorName}{g.isAnonymous && <span className="ml-2 text-xs font-normal text-ink-faint">(anonymous on page)</span>}</p>
                    <p className="text-xs text-ink-faint">{g.donorEmail}</p>
                  </td>
                  <td className="whitespace-nowrap font-semibold text-sage">{formatCents(g.amountCents)}</td>
                  <td className="text-ink-soft max-w-sm">{g.inHonorOf && <em className="block">In honor of {g.inHonorOf}</em>}{g.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
