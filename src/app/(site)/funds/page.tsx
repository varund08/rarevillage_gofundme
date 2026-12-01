import { db } from "@/lib/db";
import { raisedByFund } from "@/lib/funds";
import { FundCard } from "@/components/FundCard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Families" };

export default async function FundsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const funds = await db.fund.findMany({
    where: {
      published: true,
      status: { not: "CLOSED" },
      ...(q && {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { beneficiaryName: { contains: q, mode: "insensitive" } },
          { diagnosis: { contains: q, mode: "insensitive" } },
          { location: { contains: q, mode: "insensitive" } },
        ],
      }),
    },
    orderBy: { updatedAt: "desc" },
  });
  const raised = await raisedByFund(funds.map((f) => f.id));

  return (
    <div className="mx-auto max-w-6xl px-5 py-14">
      <h1 className="text-4xl md:text-5xl">Families in our village</h1>
      <p className="mt-3 text-ink-soft max-w-2xl">
        Search by a name, a condition or a place. Every family here is fiscally sponsored by Rare Village.
      </p>
      <form className="mt-8 max-w-lg flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Try “FOXG1”, “Lily”, or “Texas”" className="input" aria-label="Search families" />
        <button className="btn btn-plum">Search</button>
      </form>
      {funds.length === 0 ? (
        <p className="mt-14 text-ink-soft">No families match “{q}”. Try a different word.</p>
      ) : (
        <div className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {funds.map((f) => <FundCard key={f.id} fund={f} raised={raised.get(f.id) ?? 0} />)}
        </div>
      )}
    </div>
  );
}
