import Link from "next/link";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { PageTitle } from "@/components/PortalShell";
import { StatusPill } from "@/components/StatusPill";

export const metadata = { title: "Funds" };

export default async function AdminFunds({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const funds = await db.fund.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { beneficiaryName: { contains: q, mode: "insensitive" } }] } : {},
    orderBy: { name: "asc" },
    include: { members: { include: { user: { select: { name: true } } } } },
  });
  const sums = await db.ledgerEntry.groupBy({ by: ["fundId", "type"], _sum: { amountCents: true } });
  const get = (fundId: string, types: string[]) =>
    sums.filter((s) => s.fundId === fundId && types.includes(s.type)).reduce((n, s) => n + (s._sum.amountCents ?? 0), 0);

  return (
    <>
      <PageTitle title="Funds" sub={`${funds.length} funds`} action={<a href="/api/export/gifts" className="btn btn-ghost btn-sm">Export all gifts</a>} />
      <form className="mb-6 flex gap-2 max-w-md"><input name="q" defaultValue={q} placeholder="Search funds" className="input" aria-label="Search funds" /><button className="btn btn-ghost">Search</button></form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Fund</th><th>Family</th><th className="!text-right">Raised</th><th className="!text-right">Paid out</th><th className="!text-right">Balance</th><th>Status</th></tr></thead>
          <tbody>
            {funds.map((f) => (
              <tr key={f.id}>
                <td><Link href={`/admin/funds/${f.id}`} className="font-semibold text-navy hover:underline">{f.name}</Link>{!f.published && <span className="ml-2 text-xs text-ink-faint">(not published)</span>}</td>
                <td className="text-ink-soft">{f.members.map((m) => m.user.name).join(", ")}</td>
                <td className="text-right">{formatCents(get(f.id, ["DONATION", "REFUND"]))}</td>
                <td className="text-right">{formatCents(-get(f.id, ["DISBURSEMENT"]))}</td>
                <td className="text-right font-semibold">{formatCents(get(f.id, ["DONATION", "REFUND", "DISBURSEMENT", "ADJUSTMENT"]))}</td>
                <td><StatusPill status={f.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
