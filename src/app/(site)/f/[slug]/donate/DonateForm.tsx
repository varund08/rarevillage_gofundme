"use client";

import { useActionState, useState } from "react";
import { startDonation } from "./actions";
import { FormMessage, SubmitButton } from "@/components/forms";
import { formatCents, parseDollarsToCents, processingFeeFor } from "@/lib/money";
import { cn } from "@/lib/utils";

const PRESETS = [2500, 5000, 10000, 25000, 50000];

export function DonateForm({ fundId, beneficiary, feePct, demo }: { fundId: string; beneficiary: string; feePct: number; demo: boolean }) {
  const [state, action] = useActionState(startDonation, undefined);
  const [preset, setPreset] = useState<number | null>(10000);
  const [custom, setCustom] = useState("");
  const [cover, setCover] = useState(true);

  const amount = preset ?? parseDollarsToCents(custom) ?? 0;
  const fee = amount > 0 ? processingFeeFor(amount, feePct) : 0;
  const total = amount + (cover ? fee : 0);

  return (
    <form action={action} className="space-y-7">
      <input type="hidden" name="fundId" value={fundId} />
      <input type="hidden" name="amountCents" value={amount} />

      <fieldset>
        <legend className="field-label">Choose an amount</legend>
        <div className="grid grid-cols-3 gap-2.5 mt-1">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => { setPreset(p); setCustom(""); }}
              className={cn(
                "rounded-xl border py-3 font-semibold transition-colors",
                preset === p ? "border-plum bg-plum-soft text-plum" : "border-line bg-white hover:border-ink-faint",
              )}
              aria-pressed={preset === p}
            >
              {formatCents(p, { whole: true })}
            </button>
          ))}
          <div className={cn("relative rounded-xl border bg-white", preset === null ? "border-plum" : "border-line")}>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint">$</span>
            <input
              inputMode="decimal"
              placeholder="Other"
              value={custom}
              onChange={(e) => { setCustom(e.target.value); setPreset(null); }}
              className="w-full h-full rounded-xl bg-transparent pl-7 pr-3 py-3 font-semibold focus:outline-none"
              aria-label="Other amount in dollars"
            />
          </div>
        </div>
      </fieldset>

      <label className="flex items-start gap-3 rounded-xl bg-sand/60 p-4 cursor-pointer">
        <input type="checkbox" name="coverFees" checked={cover} onChange={(e) => setCover(e.target.checked)} className="mt-1 accent-[var(--color-plum)]" />
        <span className="text-sm leading-relaxed">
          <span className="font-semibold">Add {formatCents(fee)} to cover card processing</span>
          <span className="block text-ink-soft">This way {beneficiary}&rsquo;s fund gets the full {amount ? formatCents(amount) : "gift"}.</span>
        </span>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">Your name</span>
          <input name="donorName" required maxLength={100} autoComplete="name" className="input" />
        </label>
        <label className="block">
          <span className="field-label">Email for your receipt</span>
          <input name="donorEmail" type="email" required maxLength={200} autoComplete="email" className="input" />
        </label>
      </div>

      <label className="flex items-center gap-3 text-sm cursor-pointer">
        <input type="checkbox" name="isAnonymous" className="accent-[var(--color-plum)]" />
        Don&rsquo;t show my name on the page. The family and Rare Village will still see it.
      </label>

      <label className="block">
        <span className="field-label">In honor or memory of <span className="font-normal text-ink-faint">(optional)</span></span>
        <input name="inHonorOf" maxLength={120} className="input" />
      </label>

      <label className="block">
        <span className="field-label">A note for the family <span className="font-normal text-ink-faint">(optional)</span></span>
        <textarea name="message" maxLength={1000} className="input" placeholder="A few kind words go a long way." />
      </label>

      <FormMessage state={state} />

      <div className="border-t border-line pt-6">
        <div className="flex justify-between items-baseline mb-4">
          <span className="text-ink-soft">Total today</span>
          <span className="font-serif text-3xl">{formatCents(total)}</span>
        </div>
        <SubmitButton className="btn btn-primary w-full py-3.5 text-base" pendingText="Taking you to secure checkout…">
          {demo ? "Give (demo, no card charged)" : "Continue to secure payment"}
        </SubmitButton>
        <p className="mt-3 text-xs text-center text-ink-faint">
          {demo
            ? "Demo mode: no payment is processed. Connect Stripe to take real gifts."
            : "You'll pay on Stripe's secure checkout page. Rare Village never sees or stores your card number."}
        </p>
      </div>
    </form>
  );
}
