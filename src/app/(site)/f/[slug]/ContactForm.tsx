"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendFundMessage } from "./contact";
import { FormMessage, SubmitButton } from "@/components/forms";

export function ContactForm({ fundId, fundName }: { fundId: string; fundName: string }) {
  const [state, action] = useActionState(sendFundMessage, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <input type="hidden" name="fundId" value={fundId} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="field-label">Your name</span>
          <input name="senderName" required maxLength={100} autoComplete="name" className="input" /></label>
        <label className="block"><span className="field-label">Your email</span>
          <input name="senderEmail" type="email" required maxLength={200} autoComplete="email" className="input" /></label>
      </div>
      <label className="block"><span className="field-label">Message</span>
        <textarea name="body" required minLength={5} maxLength={3000} className="input" placeholder={`A question, a word of encouragement, or an offer to help ${fundName}`} /></label>
      <FormMessage state={state} />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton className="btn btn-navy" pendingText="Sending…">Send message</SubmitButton>
        <p className="text-xs text-ink-faint">Your email goes only to the family and Rare Village. It&rsquo;s never shown on this page.</p>
      </div>
    </form>
  );
}
