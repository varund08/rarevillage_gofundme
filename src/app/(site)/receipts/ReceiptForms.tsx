"use client";

import { useActionState } from "react";
import { lookupReceipts, resendThisReceipt } from "./actions";
import { FormMessage, SubmitButton } from "@/components/forms";

export function LookupForm() {
  const [state, action] = useActionState(lookupReceipts, undefined);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="field-label">The email you used when you gave</span>
        <input name="email" type="email" required maxLength={200} autoComplete="email" className="input" />
      </label>
      {/* Honeypot: hidden from people, often filled in by bots. */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <FormMessage state={state} />
      <SubmitButton className="btn btn-primary" pendingText="Sending…">Email my receipts</SubmitButton>
    </form>
  );
}

export function ResendButton({ sessionId }: { sessionId: string }) {
  const [state, action] = useActionState(() => resendThisReceipt(sessionId), undefined);
  return (
    <form action={action} className="mt-4 flex flex-wrap items-center gap-3">
      <SubmitButton className="btn btn-ghost btn-sm" pendingText="Sending…">Email me this receipt again</SubmitButton>
      {state?.message && <span className="text-sm text-teal">{state.message}</span>}
      {state?.error && <span className="text-sm text-rose-dark">{state.error}</span>}
    </form>
  );
}
