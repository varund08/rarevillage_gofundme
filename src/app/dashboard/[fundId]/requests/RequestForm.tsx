"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { submitRequest } from "../actions";
import { FormMessage, SubmitButton } from "@/components/forms";
import { CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function RequestForm({ fundId }: { fundId: string }) {
  const [state, action] = useActionState(submitRequest, undefined);
  const [type, setType] = useState<"INVOICE" | "REIMBURSEMENT">("INVOICE");
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-5">
      <input type="hidden" name="fundId" value={fundId} />
      <input type="hidden" name="type" value={type} />
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-sand p-1">
        {([["INVOICE", "Pay an invoice"], ["REIMBURSEMENT", "Pay me back"]] as const).map(([v, label]) => (
          <button key={v} type="button" onClick={() => setType(v)} aria-pressed={type === v}
            className={cn("rounded-lg py-2 text-sm font-semibold", type === v ? "bg-white shadow-sm" : "text-ink-soft")}>
            {label}
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-soft">
        {type === "INVOICE"
          ? "We pay the vendor, lab or provider directly from your fund."
          : "You already paid for something approved. We reimburse you from your fund."}
      </p>
      <label className="block"><span className="field-label">{type === "INVOICE" ? "Who should be paid?" : "Who did you pay?"}</span>
        <input name="payee" required maxLength={160} className="input" placeholder={type === "INVOICE" ? "e.g. University research lab" : "e.g. Children's Hospital pharmacy"} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="field-label">Amount</span>
          <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint">$</span>
            <input name="amount" required inputMode="decimal" className="input pl-7" placeholder="0.00" /></div>
        </label>
        <label className="block"><span className="field-label">Category</span>
          <select name="category" className="input" defaultValue="">
            <option value="" disabled>Choose one</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>
      {type === "INVOICE" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="field-label">Invoice number <span className="font-normal text-ink-faint">(optional)</span></span>
            <input name="invoiceNumber" maxLength={80} className="input" /></label>
          <label className="block"><span className="field-label">Due date <span className="font-normal text-ink-faint">(optional)</span></span>
            <input name="dueDate" type="date" className="input" /></label>
        </div>
      )}
      <label className="block"><span className="field-label">What is this for?</span>
        <textarea name="description" required maxLength={2000} className="input" placeholder="A sentence or two is plenty." /></label>
      <label className="block"><span className="field-label">{type === "INVOICE" ? "Invoice" : "Receipt"}</span>
        <input name="document" type="file" required accept="application/pdf,image/png,image/jpeg,image/webp"
          className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-navy-soft file:px-4 file:py-2 file:font-semibold file:text-navy" />
        <span className="field-hint block">PDF or photo, up to 10 MB. Only your family and Rare Village staff can see it.</span>
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-navy" pendingText="Sending…">Send to Rare Village</SubmitButton>
    </form>
  );
}
