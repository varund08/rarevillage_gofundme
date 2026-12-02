import { formatDate } from "@/lib/utils";

type Msg = { id: string; senderName: string; senderEmail: string; body: string; createdAt: Date; readAt: Date | null; fund?: { name: string } };

export function MessageList({ messages, markRead }: { messages: Msg[]; markRead: (id: string) => Promise<void> }) {
  if (messages.length === 0) {
    return <div className="card p-8 text-ink-soft">No messages yet. When someone writes from the fund page, it shows up here and you get an email.</div>;
  }
  return (
    <ul className="space-y-3">
      {messages.map((m) => (
        <li key={m.id} className={`card p-5 ${m.readAt ? "" : "border-teal/50"}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p>
              {!m.readAt && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-teal align-middle" aria-label="Unread" />}
              <span className="font-semibold">{m.senderName}</span>
              <span className="text-sm text-ink-faint"> · {m.senderEmail}</span>
              {m.fund && <span className="text-sm text-ink-soft"> · to {m.fund.name}</span>}
            </p>
            <span className="text-xs text-ink-faint">{formatDate(m.createdAt)}</span>
          </div>
          <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/90">{m.body}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`mailto:${encodeURIComponent(m.senderEmail)}?subject=${encodeURIComponent("Re: your message" + (m.fund ? ` to ${m.fund.name}` : ""))}`} className="btn btn-navy btn-sm">
              Reply by email
            </a>
            {!m.readAt && (
              <form action={markRead.bind(null, m.id)}><button className="btn btn-ghost btn-sm">Mark as read</button></form>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
