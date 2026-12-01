"use client";

import { useActionState, useEffect, useRef } from "react";
import { addMilestone, postUpdate } from "../actions";
import { FormMessage, SubmitButton } from "@/components/forms";

export function MilestoneForm({ fundId }: { fundId: string }) {
  const [state, action] = useActionState(addMilestone, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <input type="hidden" name="fundId" value={fundId} />
      <label className="block"><span className="field-label">Milestone</span>
        <input name="title" required maxLength={140} className="input" placeholder="e.g. Natural history study enrolls first 10 patients" /></label>
      <label className="block"><span className="field-label">What it makes possible <span className="font-normal text-ink-faint">(optional)</span></span>
        <textarea name="description" maxLength={1000} className="input !min-h-20" /></label>
      <label className="block"><span className="field-label">Reached at <span className="font-normal text-ink-faint">(optional)</span></span>
        <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint">$</span>
          <input name="target" inputMode="decimal" className="input pl-7" placeholder="25,000" /></div>
        <span className="field-hint block">Shown as reached automatically once you&rsquo;ve raised this much. You can also mark it reached yourself.</span></label>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-plum btn-sm">Add milestone</SubmitButton>
    </form>
  );
}

export function UpdateForm({ fundId }: { fundId: string }) {
  const [state, action] = useActionState(postUpdate, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <input type="hidden" name="fundId" value={fundId} />
      <label className="block"><span className="field-label">Title</span>
        <input name="title" required maxLength={160} className="input" placeholder="A good week at clinic" /></label>
      <label className="block"><span className="field-label">Update</span>
        <textarea name="body" required maxLength={8000} className="input" /></label>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-plum btn-sm" pendingText="Posting…">Post update</SubmitButton>
    </form>
  );
}
