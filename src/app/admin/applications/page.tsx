import Link from "next/link";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageTitle } from "@/components/PortalShell";
import { StatusPill } from "@/components/StatusPill";
import { approveApplication } from "../actions";
import { DeclineApplicationForm } from "../AdminForms";

export const metadata = { title: "Applications" };

export default async function AdminApplications() {
  const apps = await db.application.findMany({
    where: { status: { not: "DRAFT" } },
    orderBy: [{ status: "desc" }, { signedAt: "desc" }],
    include: { user: { select: { name: true, email: true } } },
    take: 200,
  });
  const waiting = apps.filter((a) => a.status === "SUBMITTED");
  const done = apps.filter((a) => a.status !== "SUBMITTED");

  return (
    <>
      <PageTitle title="Applications" sub="Approving an application creates the family's fund and gives them access to their portal." />
      {waiting.length === 0 && <div className="card p-8 text-ink-soft">No applications waiting.</div>}
      <div className="space-y-4">
        {waiting.map((a) => (
          <article key={a.id} className="card p-6">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <p className="font-serif text-2xl">{a.fundName}</p>
                <p className="text-sm text-ink-soft">{a.user.name} ({a.relationship}) · {a.user.email} · {a.phone} · {a.city}, {a.state}</p>
              </div>
              <StatusPill status={a.status} />
            </div>
            <dl className="mt-5 grid gap-4 md:grid-cols-2 text-sm">
              <div><dt className="font-semibold">Diagnosis</dt><dd className="text-ink-soft">{a.diagnosis}</dd></div>
              <div><dt className="font-semibold">Goal</dt><dd className="text-ink-soft">{a.goalCents ? formatCents(a.goalCents, { whole: true }) : "Not set"}{a.researchPartner && ` · Partner: ${a.researchPartner}`}</dd></div>
              <div><dt className="font-semibold">About the family</dt><dd className="text-ink-soft whitespace-pre-line">{a.diagnosisDetail}</dd></div>
              <div><dt className="font-semibold">What the fund pays for</dt><dd className="text-ink-soft whitespace-pre-line">{a.purpose}</dd></div>
            </dl>
            <p className="mt-4 text-xs text-ink-faint">Signed electronically as &ldquo;{a.signatureName}&rdquo; on {a.signedAt && a.signedAt.toLocaleString("en-US")} from {a.signedIp}</p>
            <div className="mt-5 flex flex-wrap gap-2 items-start">
              <form action={approveApplication.bind(null, a.id)}><button className="btn btn-primary btn-sm">Approve &amp; create fund</button></form>
              <DeclineApplicationForm id={a.id} />
            </div>
          </article>
        ))}
      </div>

      {done.length > 0 && (
        <>
          <h2 className="mt-12 text-xl">Reviewed</h2>
          <div className="card mt-4 overflow-x-auto">
            <table className="table">
              <thead><tr><th>Fund</th><th>Applicant</th><th>Reviewed</th><th>Status</th></tr></thead>
              <tbody>
                {done.map((a) => (
                  <tr key={a.id}>
                    <td>{a.fundId ? <Link className="text-plum font-semibold hover:underline" href={`/admin/funds/${a.fundId}`}>{a.fundName}</Link> : a.fundName}</td>
                    <td>{a.user.name}</td>
                    <td>{a.reviewedAt && formatDate(a.reviewedAt)}</td>
                    <td><StatusPill status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
