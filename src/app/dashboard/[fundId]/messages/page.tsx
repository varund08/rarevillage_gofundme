import { requireFundAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageTitle } from "@/components/PortalShell";
import { MessageList } from "@/components/MessageList";
import { markMessageRead } from "../actions";

export const metadata = { title: "Messages" };

export default async function MessagesPage({ params }: { params: Promise<{ fundId: string }> }) {
  const { fundId } = await params;
  await requireFundAccess(fundId);
  const messages = await db.fundMessage.findMany({ where: { fundId }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageTitle title="Messages" sub="Notes from donors and visitors to your page. Reply by email; your address stays private until you do." />
      <MessageList messages={messages} markRead={markMessageRead.bind(null, fundId)} />
    </>
  );
}
