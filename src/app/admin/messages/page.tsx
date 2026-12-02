import { db } from "@/lib/db";
import { PageTitle } from "@/components/PortalShell";
import { MessageList } from "@/components/MessageList";
import { adminMarkMessageRead } from "../actions";

export const metadata = { title: "Messages" };

export default async function AdminMessages() {
  const messages = await db.fundMessage.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { fund: { select: { name: true } } } });
  return (
    <>
      <PageTitle title="Messages" sub="Every message sent from a fund page. Funds without a family account yet route their messages to staff." />
      <MessageList messages={messages} markRead={adminMarkMessageRead} />
    </>
  );
}
