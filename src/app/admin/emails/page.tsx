import { db } from "@/lib/db";
import { emailConfigured } from "@/lib/email";
import { PageTitle } from "@/components/PortalShell";
import { StatusPill } from "@/components/StatusPill";

export const metadata = { title: "Email outbox" };

export default async function EmailOutbox() {
  const emails = await db.emailLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      <PageTitle
        title="Email outbox"
        sub={
          emailConfigured()
            ? "Every receipt and notification the site has sent, newest first."
            : "Email isn't connected yet (no RESEND_API_KEY), so emails are recorded here instead of sent."
        }
      />
      {emails.length === 0 && <div className="card p-8 text-ink-soft">No emails yet.</div>}
      <div className="space-y-3">
        {emails.map((e) => (
          <details key={e.id} className="card p-5 group">
            <summary className="cursor-pointer list-none flex flex-wrap items-center justify-between gap-3">
              <span>
                <span className="font-semibold">{e.subject}</span>
                <span className="block text-sm text-ink-faint">to {e.to}{e.replyTo ? ` · reply-to ${e.replyTo}` : ""}</span>
              </span>
              <span className="flex items-center gap-3 text-xs text-ink-faint">
                {e.createdAt.toLocaleString("en-US")}
                <StatusPill status={e.status} />
              </span>
            </summary>
            {e.error && <p className="mt-3 text-sm text-rose-dark">{e.error}</p>}
            <iframe
              title={`Preview of ${e.subject}`}
              sandbox=""
              srcDoc={e.html}
              className="mt-4 w-full h-[520px] rounded-xl border border-line bg-cream"
            />
          </details>
        ))}
      </div>
    </>
  );
}
