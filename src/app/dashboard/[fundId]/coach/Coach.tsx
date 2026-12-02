"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string };

export function Coach({
  fundId,
  initial,
  starters,
  firstName,
}: {
  fundId: string;
  initial: Msg[];
  starters: { label: string; prompt: string }[];
  firstName: string;
}) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setInput("");
    setBusy(true);
    setMessages((m) => [...m, { role: "user", content: message }, { role: "assistant", content: "" }]);
    const append = (chunk: string) =>
      setMessages((m) => {
        const next = m.slice();
        const last = next[next.length - 1];
        next[next.length - 1] = { ...last, content: last.content + chunk };
        return next;
      });
    try {
      const res = await fetch(`/api/coach/${fundId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      if (!res.ok || !res.body) {
        append((await res.text().catch(() => "")) || "Sorry, something went wrong. Please try again.");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        append(decoder.decode(value, { stream: true }));
      }
    } catch {
      append("Sorry, the connection dropped. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    if (!confirm("Start a new conversation? This clears the coach's memory of this chat.")) return;
    await fetch(`/api/coach/${fundId}`, { method: "DELETE" });
    setMessages([]);
  }

  async function copy(i: number) {
    await navigator.clipboard.writeText(messages[i].content);
    setCopied(i);
    setTimeout(() => setCopied(null), 1800);
  }

  const empty = messages.length === 0;

  return (
    <div className="card flex flex-col min-h-[560px] max-h-[calc(100vh-14rem)]">
      <div className="flex-1 overflow-y-auto p-5 md:p-7 space-y-5" aria-live="polite">
        {empty && (
          <div className="max-w-xl">
            <p className="font-serif text-2xl text-navy">Hi {firstName}, how can I help today?</p>
            <p className="mt-2 text-ink-soft leading-relaxed">
              I know your fund&rsquo;s goal, progress, milestones and story, so you don&rsquo;t have to explain them. Pick a starting point
              or ask anything about fundraising.
            </p>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="flex justify-end">
              <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-navy px-4 py-3 text-white leading-relaxed">{m.content}</p>
            </div>
          ) : (
            <div key={i} className="max-w-[92%]">
              <div className="whitespace-pre-wrap rounded-2xl rounded-bl-md bg-cream border border-line px-4 py-3 leading-relaxed">
                {m.content || <span className="inline-flex gap-1 text-ink-faint" aria-label="Thinking"><Dot /><Dot d="150ms" /><Dot d="300ms" /></span>}
              </div>
              {m.content && !(busy && i === messages.length - 1) && (
                <button type="button" onClick={() => copy(i)} className="mt-1.5 ml-1 text-xs font-semibold text-teal hover:underline">
                  {copied === i ? "Copied" : "Copy"}
                </button>
              )}
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-line p-4 md:p-5 space-y-3">
        <div className="flex flex-wrap gap-2">
          {starters.map((s) => (
            <button key={s.label} type="button" disabled={busy} onClick={() => send(s.prompt)}
              className="rounded-full border border-line bg-white px-3 py-1.5 text-sm text-ink-soft hover:border-teal hover:text-teal disabled:opacity-50">
              {s.label}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            rows={2}
            maxLength={4000}
            placeholder="Ask for a draft, an idea, or a plan…"
            className="input !min-h-0 resize-none"
            aria-label="Message the fundraising coach"
          />
          <button type="submit" disabled={busy || !input.trim()} className={cn("btn btn-primary", busy && "cursor-wait")}>
            {busy ? "Writing…" : "Send"}
          </button>
        </form>
        <div className="flex justify-between text-xs text-ink-faint">
          <span>The coach can make mistakes. Check names, numbers and dates before you share anything.</span>
          {!empty && <button type="button" onClick={clear} disabled={busy} className="hover:text-ink">New conversation</button>}
        </div>
      </div>
    </div>
  );
}

function Dot({ d = "0ms" }: { d?: string }) {
  return <span className="h-1.5 w-1.5 rounded-full bg-ink-faint animate-bounce" style={{ animationDelay: d }} />;
}
