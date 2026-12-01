import { requireFundAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageTitle } from "@/components/PortalShell";
import { deleteMilestone, toggleMilestone } from "../actions";
import { MilestoneForm, UpdateForm } from "./Forms";

export const metadata = { title: "Milestones & updates" };

export default async function MilestonesPage({ params }: { params: Promise<{ fundId: string }> }) {
  const { fundId } = await params;
  await requireFundAccess(fundId);
  const [milestones, updates] = await Promise.all([
    db.milestone.findMany({ where: { fundId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    db.fundUpdate.findMany({ where: { fundId }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <>
      <PageTitle title="Milestones & updates" sub="Donors give more when they can see the goal and how far you've come. Both show on your public page." />
      <div className="grid gap-10 xl:grid-cols-2">
        <section>
          <h2 className="text-xl">Milestones</h2>
          <div className="card mt-4 divide-y divide-sand">
            {milestones.length === 0 && <p className="p-5 text-sm text-ink-soft">No milestones yet.</p>}
            {milestones.map((m) => (
              <div key={m.id} className="p-5 flex gap-4 justify-between">
                <div>
                  <p className="font-semibold">{m.title}</p>
                  <p className="text-xs text-ink-faint mt-0.5">
                    {m.targetCents > 0 && `At ${formatCents(m.targetCents, { whole: true })}`}
                    {m.reachedAt && <span className="text-sage font-semibold"> · Reached {formatDate(m.reachedAt)}</span>}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <form action={toggleMilestone.bind(null, fundId, m.id)}><button className="btn btn-ghost btn-sm">{m.reachedAt ? "Undo" : "Mark reached"}</button></form>
                  <form action={deleteMilestone.bind(null, fundId, m.id)}><button className="btn btn-ghost btn-sm text-coral-dark" aria-label={`Remove ${m.title}`}>Remove</button></form>
                </div>
              </div>
            ))}
          </div>
          <div className="card mt-4 p-5"><MilestoneForm fundId={fundId} /></div>
        </section>
        <section>
          <h2 className="text-xl">Updates</h2>
          <div className="card mt-4 p-5"><UpdateForm fundId={fundId} /></div>
          <div className="mt-6 space-y-5">
            {updates.map((u) => (
              <article key={u.id} className="border-l-2 border-coral/40 pl-4">
                <p className="text-xs text-ink-faint">{formatDate(u.createdAt, "long")}</p>
                <p className="font-semibold">{u.title}</p>
                <p className="text-sm text-ink-soft mt-1 line-clamp-3">{u.body}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
