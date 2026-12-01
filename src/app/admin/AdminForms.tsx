"use client";

import { useActionState, useState } from "react";
import { addMember, declineApplication, declineRequest, markPaid, recordEntry } from "./actions";
import { FormMessage, SubmitButton } from "@/components/forms";

export function MarkPaidForm({ id }: { id: string }) {
  const [state, action] = useActionState(markPaid, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-2">
        <input name="paymentRef" placeholder="Check # or ACH ref" maxLength={120} className="input !py-1.5 text-sm" aria-label="Payment reference" />
        <SubmitButton className="btn btn-plum btn-sm" pendingText="…">Mark paid</SubmitButton>
      </div>
      <label className="flex items-center gap-2 text-xs text-ink-faint"><input type="checkbox" name="override" /> Pay anyway if the fund is short</label>
      <FormMessage state={state} />
    </form>
  );
}

function DeclineForm({ id, action: serverAction }: { id: string; action: typeof declineRequest }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(serverAction, undefined);
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost btn-sm">Decline</button>;
  return (
    <form action={action} className="space-y-2 w-full">
      <input type="hidden" name="id" value={id} />
      <textarea name="note" required maxLength={1000} placeholder="A note for the family" className="input !min-h-16 text-sm" />
      <div className="flex gap-2">
        <SubmitButton className="btn btn-ghost btn-sm text-coral-dark">Confirm decline</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">Cancel</button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export const DeclineRequestForm = ({ id }: { id: string }) => <DeclineForm id={id} action={declineRequest} />;
export const DeclineApplicationForm = ({ id }: { id: string }) => <DeclineForm id={id} action={declineApplication} />;

export function EntryForm({ fundId }: { fundId: string }) {
  const [state, action] = useActionState(recordEntry, undefined);
  const [kind, setKind] = useState<"offline_gift" | "adjustment">("offline_gift");
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="fundId" value={fundId} />
      <input type="hidden" name="kind" value={kind} />
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-sand p-1 text-sm">
        <button type="button" onClick={() => setKind("offline_gift")} className={`rounded-lg py-1.5 font-semibold ${kind === "offline_gift" ? "bg-white shadow-sm" : "text-ink-soft"}`}>Check / wire gift</button>
        <button type="button" onClick={() => setKind("adjustment")} className={`rounded-lg py-1.5 font-semibold ${kind === "adjustment" ? "bg-white shadow-sm" : "text-ink-soft"}`}>Correction</button>
      </div>
      {kind === "offline_gift" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="donorName" placeholder="Donor name" maxLength={100} className="input" aria-label="Donor name" />
          <input name="donorEmail" placeholder="Donor email (optional)" maxLength={200} className="input" aria-label="Donor email" />
        </div>
      ) : (
        <select name="direction" className="input" aria-label="Direction">
          <option value="in">Add to the fund</option>
          <option value="out">Take from the fund</option>
        </select>
      )}
      <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
        <input name="amount" inputMode="decimal" required placeholder="$ amount" className="input" aria-label="Amount" />
        <input name="description" required maxLength={300} placeholder={kind === "offline_gift" ? "e.g. Check #1042" : "Reason for the correction"} className="input" aria-label="Description" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-plum btn-sm" pendingText="Recording…">Record</SubmitButton>
    </form>
  );
}

export function AddMemberForm({ fundId }: { fundId: string }) {
  const [state, action] = useActionState(addMember, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="fundId" value={fundId} />
      <div className="flex gap-2">
        <input name="email" type="email" required placeholder="family member's email" className="input" aria-label="Email" />
        <SubmitButton className="btn btn-ghost btn-sm">Add</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
