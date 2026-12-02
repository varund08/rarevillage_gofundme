import Link from "next/link";
import { requireFundAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { STARTERS } from "@/lib/coach";
import { PageTitle } from "@/components/PortalShell";
import { Coach } from "./Coach";

export const metadata = { title: "Fundraising coach" };

export default async function CoachPage({ params }: { params: Promise<{ fundId: string }> }) {
  const { fundId } = await params;
  const user = await requireFundAccess(fundId);
  const history = await db.coachMessage.findMany({
    where: { fundId, userId: user.id },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: { role: true, content: true },
  });
  const connected = !!process.env.ANTHROPIC_API_KEY;

  return (
    <>
      <PageTitle
        title="Fundraising coach"
        sub={<>Drafts, ideas and plans for your fund, written with your fund&rsquo;s details in mind. Prefer a checklist? See the <Link href="/dashboard/tips" className="font-semibold text-teal hover:underline">fundraising tips</Link>.</>}
      />
      {!connected && (
        <p className="mb-4 rounded-xl bg-honey-soft px-4 py-3 text-sm">
          The coach needs an Anthropic API key before it can answer. Add <code>ANTHROPIC_API_KEY</code> to the site&rsquo;s environment settings.
        </p>
      )}
      <Coach
        fundId={fundId}
        firstName={user.name.split(" ")[0]}
        starters={STARTERS}
        initial={history.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }))}
      />
    </>
  );
}
