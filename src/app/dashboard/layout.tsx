import { requireUser } from "@/lib/auth";
import { myFunds } from "@/lib/funds";
import { db } from "@/lib/db";
import { NavHeading, NavLink, PortalShell } from "@/components/PortalShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const funds = await myFunds(user.id);
  const unread = await db.fundMessage.groupBy({ by: ["fundId"], where: { fundId: { in: funds.map((f) => f.id) }, readAt: null }, _count: true });
  const badge = (fundId: string) => {
    const n = unread.find((u) => u.fundId === fundId)?._count ?? 0;
    return n ? <span className="ml-2 rounded-full bg-teal px-1.5 py-0.5 text-[0.7rem] font-bold text-white">{n}</span> : null;
  };

  const nav = (
    <>
      <NavLink href="/dashboard">Home</NavLink>
      {funds.map((f) => (
        <div key={f.id} className="contents">
          <NavHeading>{f.name}</NavHeading>
          <NavLink href={`/dashboard/${f.id}`}>Overview</NavLink>
          <NavLink href={`/dashboard/${f.id}/requests`}>Invoices &amp; reimbursements</NavLink>
          <NavLink href={`/dashboard/${f.id}/gifts`}>Gifts</NavLink>
          <NavLink href={`/dashboard/${f.id}/messages`}>Messages{badge(f.id)}</NavLink>
          <NavLink href={`/dashboard/${f.id}/coach`}>Fundraising coach</NavLink>
          <NavLink href={`/dashboard/${f.id}/page-editor`}>Fundraising page</NavLink>
          <NavLink href={`/dashboard/${f.id}/milestones`}>Milestones &amp; updates</NavLink>
          <NavLink href={`/dashboard/${f.id}/statement`}>Statement</NavLink>
        </div>
      ))}
      <NavHeading>Help</NavHeading>
      <NavLink href="/dashboard/tips">Fundraising tips</NavLink>
      {funds.length === 0 && <NavLink href="/apply">Apply for a fund</NavLink>}
      {user.role === "ADMIN" && <NavLink href="/admin">Staff admin →</NavLink>}
    </>
  );

  return <PortalShell user={user} nav={nav} label="Family portal">{children}</PortalShell>;
}
