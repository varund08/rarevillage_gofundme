import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { fundTotals } from "@/lib/funds";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageTitle, Stat } from "@/components/PortalShell";
import { StatusPill } from "@/components/StatusPill";
import { setFundStatus } from "../../actions";
import { AddMemberForm, EntryForm } from "../../AdminForms";

export default async function AdminFund({ params }: { params: Promise<{ fundId: string }> }) {
  const { fundId } = await params;
  const fund = await db.fund.findUnique({ where: { id: fundId }, include: { members: { include: { user: true } } } });
  if (!fund) notFound();
  const [t, ledger] = await Promise.all([
    fundTotals(fundId),
    db.ledgerEntry.findMany({ where: { fundId }, orderBy: { createdAt: "desc" }, take: 25 }),
  ]);

  return (
    <>
      <PageTitle
        title={fund.name}
        sub={<><StatusPill status={fund.status} /> <span className="ml-2">{fund.diagnosis}</span></>}
        action={
          <div className="flex flex-wrap gap-2">
            <Link href={`/f/${fund.slug}`} className="btn btn-ghost btn-sm">Public page</Link>
            <Link href={`/dashboard/${fund.id}`} className="btn btn-ghost btn-sm">Family view</Link>
            <a href={`/api/export/statement?fundId=${fund.id}`} className="btn btn-ghost btn-sm">Statement CSV</a>
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Balance" value={formatCents(t.balanceCents)} tone="sage" />
        <Stat label="Raised" value={formatCents(t.raisedCents)} hint={`${t.donorCount} gifts`} />
        <Stat label="Paid out" value={formatCents(t.spentCents)} tone="plum" />
        <Stat label="Pending requests" value={formatCents(t.pendingCents)} tone="honey" />
      </div>

      <div className="mt-10 grid gap-8 xl:grid-cols-[1.3fr_1fr]">
        <section>
          <h2 className="text-xl">Recent ledger</h2>
          <div className="card mt-4 overflow-x-auto">
            <table className="table">
              <tbody>
                {ledger.length === 0 && <tr><td className="text-ink-soft">No entries yet.</td></tr>}
                {ledger.map((e) => (
                  <tr key={e.id}>
                    <td className="whitespace-nowrap text-ink-soft">{formatDate(e.createdAt)}</td>
                    <td>{e.description}<span className="ml-2 text-xs text-ink-faint">{e.type.toLowerCase()}</span></td>
                    <td className={`text-right whitespace-nowrap font-semibold ${e.amountCents >= 0 ? "text-sage" : ""}`}>{e.amountCents >= 0 ? "+" : "−"}{formatCents(Math.abs(e.amountCents))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-lg">Record an entry</h2>
            <p className="text-sm text-ink-soft mt-1 mb-4">For checks, wires and corrections. Entries can&rsquo;t be edited later. To fix a mistake, record a correction.</p>
            <EntryForm fundId={fund.id} />
          </section>
          <section className="card p-5">
            <h2 className="text-lg">Family members with access</h2>
            <ul className="mt-3 mb-4 text-sm space-y-1">
              {fund.members.map((m) => <li key={m.userId}>{m.user.name} <span className="text-ink-faint">· {m.user.email}</span></li>)}
            </ul>
            <AddMemberForm fundId={fund.id} />
          </section>
          <section className="card p-5">
            <h2 className="text-lg">Fund status</h2>
            <p className="text-sm text-ink-soft mt-1 mb-4">Paused funds keep their page but stop taking gifts.</p>
            <div className="flex gap-2">
              {(["ACTIVE", "PAUSED", "CLOSED"] as const).map((s) => (
                <form key={s} action={setFundStatus.bind(null, fund.id, s)}>
                  <button disabled={fund.status === s} className={`btn btn-sm ${fund.status === s ? "btn-plum" : "btn-ghost"}`}>{s.charAt(0) + s.slice(1).toLowerCase()}</button>
                </form>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
