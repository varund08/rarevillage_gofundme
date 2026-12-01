import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { myFunds } from "@/lib/funds";
import { PageTitle } from "@/components/PortalShell";
import { StatusPill } from "@/components/StatusPill";
import { formatDate } from "@/lib/utils";

export default async function DashboardHome() {
  const user = await requireUser();
  const funds = await myFunds(user.id);
  if (funds.length === 1) redirect(`/dashboard/${funds[0].id}`);

  const applications = await db.application.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <PageTitle title={`Hi, ${firstName}`} sub="This is your family's home base at Rare Village." />

      {funds.length > 1 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {funds.map((f) => (
            <Link key={f.id} href={`/dashboard/${f.id}`} className="card p-6 hover:border-ink-faint">
              <p className="font-serif text-xl">{f.name}</p>
              <p className="text-sm text-ink-soft mt-1">{f.diagnosis}</p>
            </Link>
          ))}
        </div>
      )}

      {funds.length === 0 && applications.length === 0 && (
        <div className="card p-8 max-w-2xl">
          <h2 className="text-2xl">Let&rsquo;s get your fund started</h2>
          <p className="mt-3 text-ink-soft leading-relaxed">
            The application takes about 15 minutes and replaces the PDF you may have heard about. Once Rare Village approves it,
            you&rsquo;ll get your own fundraising page and this portal will show every gift and payment.
          </p>
          <Link href="/apply" className="btn btn-primary mt-6">Start the application</Link>
        </div>
      )}

      {applications.length > 0 && (
        <div className="max-w-2xl space-y-4">
          <h2 className="text-xl">Your applications</h2>
          {applications.map((a) => (
            <div key={a.id} className="card p-6">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold">{a.fundName}</p>
                <StatusPill status={a.status} />
              </div>
              <p className="mt-2 text-sm text-ink-soft">
                {a.status === "DRAFT" && <>Saved but not yet submitted. <Link className="text-plum font-semibold hover:underline" href="/apply">Finish it</Link></>}
                {a.status === "SUBMITTED" && `Submitted ${formatDate(a.signedAt ?? a.updatedAt, "long")}. Our team usually reviews within a few business days.`}
                {a.status === "APPROVED" && "Approved. Welcome to the village."}
                {a.status === "DECLINED" && (a.reviewNote || "Our team will be in touch with more detail.")}
              </p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
