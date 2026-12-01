"use client";

import { useActionState } from "react";
import type { Application } from "@prisma/client";
import { saveApplication } from "./actions";
import { FormMessage } from "@/components/forms";

export function ApplicationForm({ draft, userName }: { draft: Application | null; userName: string }) {
  const [state, action, pending] = useActionState(saveApplication, undefined);
  const d = draft;

  return (
    <form action={action} className="space-y-10">
      <section className="space-y-5">
        <h2 className="text-2xl">1. About your fund</h2>
        <label className="block"><span className="field-label">Fund name</span>
          <input name="fundName" defaultValue={d?.fundName} required maxLength={100} className="input" placeholder="Lily's Fund for FOXG1 Research" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="field-label">Who is the fund for?</span>
            <input name="beneficiaryName" defaultValue={d?.beneficiaryName} required maxLength={80} className="input" placeholder="First name" /></label>
          <label className="block"><span className="field-label">Your relationship to them</span>
            <input name="relationship" defaultValue={d?.relationship} required maxLength={60} className="input" placeholder="Parent, grandparent, self…" /></label>
        </div>
        <label className="block"><span className="field-label">Diagnosis</span>
          <input name="diagnosis" defaultValue={d?.diagnosis} required maxLength={120} className="input" /></label>
        <label className="block"><span className="field-label">Tell us about the diagnosis and your family</span>
          <textarea name="diagnosisDetail" defaultValue={d?.diagnosisDetail} maxLength={4000} className="input" /></label>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl">2. What the fund will pay for</h2>
        <label className="block"><span className="field-label">What will the money pay for?</span>
          <textarea name="purpose" defaultValue={d?.purpose} maxLength={4000} className="input" placeholder="Research, therapies, equipment, travel to see specialists…" />
          <span className="field-hint block">As a fiscal sponsor, Rare Village pays invoices and reimbursements that fit the fund&rsquo;s charitable purpose.</span></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="field-label">Fundraising goal</span>
            <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint">$</span>
              <input name="goal" inputMode="decimal" defaultValue={d?.goalCents ? String(d.goalCents / 100) : ""} className="input pl-7" /></div></label>
          <label className="block"><span className="field-label">Research partner <span className="font-normal text-ink-faint">(if any)</span></span>
            <input name="researchPartner" defaultValue={d?.researchPartner ?? ""} maxLength={120} className="input" /></label>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl">3. How to reach you</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block"><span className="field-label">Phone</span>
            <input name="phone" type="tel" defaultValue={d?.phone} maxLength={30} autoComplete="tel" className="input" /></label>
          <label className="block"><span className="field-label">City</span>
            <input name="city" defaultValue={d?.city} maxLength={80} autoComplete="address-level2" className="input" /></label>
          <label className="block"><span className="field-label">State</span>
            <input name="state" defaultValue={d?.state} maxLength={40} autoComplete="address-level1" className="input" /></label>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl">4. Agreement &amp; signature</h2>
        <div className="rounded-xl bg-sand/70 p-5 text-sm text-ink-soft leading-relaxed max-h-56 overflow-y-auto space-y-2">
          {/* PLACEHOLDER: replace with Rare Village's actual fiscal sponsorship agreement text. */}
          <p className="font-semibold text-ink">Fiscal sponsorship agreement (summary, for review)</p>
          <p>Gifts to the fund are made to Rare Village Foundation, which keeps legal control of the money as required for tax-deductible giving.</p>
          <p>Rare Village pays approved invoices and reimbursements that fit the fund&rsquo;s charitable purpose. Payments can&rsquo;t go to personal living expenses unrelated to the diagnosis.</p>
          <p>You agree to give accurate information, to keep receipts, and to let Rare Village share fund activity on your page.</p>
          <p>Either party may end the agreement with written notice. Any balance left stays with Rare Village for a related charitable purpose.</p>
        </div>
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input type="checkbox" name="agree" className="mt-1 accent-[var(--color-plum)]" />
          I&rsquo;ve read the fiscal sponsorship agreement and agree to its terms.
        </label>
        <label className="block max-w-md"><span className="field-label">Type your full name to sign</span>
          <input name="signatureName" maxLength={100} className="input font-serif text-lg italic" placeholder={userName} autoComplete="off" />
          <span className="field-hint block">Typing your name counts as your electronic signature. We save the date and time.</span></label>
      </section>

      <FormMessage state={state} />
      <div className="flex flex-wrap gap-3 border-t border-line pt-6">
        <button name="intent" value="submit" className="btn btn-primary" disabled={pending}>{pending ? "Sending…" : "Sign & submit application"}</button>
        <button name="intent" value="draft" className="btn btn-ghost" disabled={pending} formNoValidate>Save and finish later</button>
      </div>
    </form>
  );
}
