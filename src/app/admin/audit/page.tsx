import { db } from "@/lib/db";
import { PageTitle } from "@/components/PortalShell";

export const metadata = { title: "Activity log" };

export default async function AuditPage() {
  const logs = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 300, include: { user: { select: { name: true } } } });
  return (
    <>
      <PageTitle title="Activity log" sub="Every sign-in, payment, approval and edit, with who did it and when." />
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>When</th><th>Who</th><th>What</th><th>Record</th><th>IP</th></tr></thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap">{l.createdAt.toLocaleString("en-US")}</td>
                <td>{l.user?.name ?? "System"}</td>
                <td><code className="text-xs">{l.action}</code></td>
                <td className="text-xs text-ink-soft">{l.entity} {l.entityId.slice(-8)}</td>
                <td className="text-xs text-ink-faint">{l.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
