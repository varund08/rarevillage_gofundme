import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { NavHeading, NavLink, PortalShell } from "@/components/PortalShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [reqs, apps] = await Promise.all([
    db.disbursement.count({ where: { status: { in: ["SUBMITTED", "APPROVED"] } } }),
    db.application.count({ where: { status: "SUBMITTED" } }),
  ]);
  const badge = (n: number) => (n ? <span className="ml-2 rounded-full bg-coral px-1.5 py-0.5 text-[0.7rem] font-bold text-white">{n}</span> : null);

  const nav = (
    <>
      <NavLink href="/admin">Overview</NavLink>
      <NavHeading>To do</NavHeading>
      <NavLink href="/admin/requests">Invoices to pay{badge(reqs)}</NavLink>
      <NavLink href="/admin/applications">Applications{badge(apps)}</NavLink>
      <NavHeading>Records</NavHeading>
      <NavLink href="/admin/funds">Funds</NavLink>
      <NavLink href="/admin/gifts">All gifts</NavLink>
      <NavLink href="/admin/audit">Activity log</NavLink>
    </>
  );
  return <PortalShell user={user} nav={nav} label="Rare Village staff">{children}</PortalShell>;
}
