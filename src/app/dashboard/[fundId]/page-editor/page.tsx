import Link from "next/link";
import { notFound } from "next/navigation";
import { requireFundAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageTitle } from "@/components/PortalShell";
import { setPublished } from "../actions";
import { PageEditor } from "./PageEditor";

export const metadata = { title: "Fundraising page" };

export default async function PageEditorPage({ params }: { params: Promise<{ fundId: string }> }) {
  const { fundId } = await params;
  await requireFundAccess(fundId);
  const fund = await db.fund.findUnique({ where: { id: fundId } });
  if (!fund) notFound();

  const toggle = setPublished.bind(null, fund.id, !fund.published);

  return (
    <>
      <PageTitle
        title="Your fundraising page"
        sub={fund.published ? "Your page is live. Changes show up as soon as you save." : "Your page is private until you publish it."}
        action={
          <div className="flex gap-2">
            <Link href={`/f/${fund.slug}`} target="_blank" className="btn btn-ghost btn-sm">{fund.published ? "View page" : "Preview"}</Link>
            <form action={toggle}>
              <button className={fund.published ? "btn btn-ghost btn-sm" : "btn btn-primary btn-sm"}>
                {fund.published ? "Unpublish" : "Publish page"}
              </button>
            </form>
          </div>
        }
      />
      <PageEditor fund={fund} />
    </>
  );
}
