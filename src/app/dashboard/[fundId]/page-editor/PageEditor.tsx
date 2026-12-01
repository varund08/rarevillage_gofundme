"use client";

import { useActionState, useState } from "react";
import type { Fund } from "@prisma/client";
import { savePage } from "../actions";
import { FormMessage, SubmitButton } from "@/components/forms";
import { TEMPLATES } from "@/lib/constants";
import { cn } from "@/lib/utils";

function TemplateSketch({ kind }: { kind: string }) {
  // Tiny wireframes so families can see the difference at a glance.
  const bar = "rounded-sm bg-ink/10";
  if (kind === "SIMPLE")
    return (
      <div className="flex gap-1.5 h-full"><div className="w-1/3 rounded bg-coral/30" /><div className="flex-1 space-y-1"><div className={cn(bar, "h-2 w-3/4")} /><div className={cn(bar, "h-1.5")} /><div className={cn(bar, "h-1.5 w-2/3")} /></div></div>
    );
  if (kind === "JOURNEY")
    return (
      <div className="flex gap-1.5 h-full"><div className="flex-1 space-y-1"><div className={cn(bar, "h-2 w-2/3")} /><div className="h-5 rounded bg-coral/30" /><div className="flex gap-1 items-center"><span className="h-2 w-2 rounded-full bg-sage" /><div className={cn(bar, "h-1.5 flex-1")} /></div><div className="flex gap-1 items-center"><span className="h-2 w-2 rounded-full bg-sage" /><div className={cn(bar, "h-1.5 flex-1")} /></div></div><div className="w-1/4 rounded bg-plum/15" /></div>
    );
  return (
    <div className="space-y-1.5 h-full"><div className="h-7 rounded bg-coral/30" /><div className="flex gap-1.5"><div className="flex-1 space-y-1"><div className={cn(bar, "h-1.5")} /><div className={cn(bar, "h-1.5 w-4/5")} /></div><div className="w-1/4 h-4 rounded bg-plum/15" /></div></div>
  );
}

export function PageEditor({ fund }: { fund: Fund }) {
  const [state, action] = useActionState(savePage, undefined);
  const [template, setTemplate] = useState<string>(fund.template);

  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="fundId" value={fund.id} />
      <input type="hidden" name="template" value={template} />

      <section>
        <h2 className="text-xl">Choose a layout</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {TEMPLATES.map((t) => (
            <button key={t.value} type="button" onClick={() => setTemplate(t.value)} aria-pressed={template === t.value}
              className={cn("text-left rounded-[var(--radius-card)] border-2 bg-white p-4 transition-colors", template === t.value ? "border-plum" : "border-line hover:border-ink-faint")}>
              <div className="h-16 rounded-lg bg-cream p-2"><TemplateSketch kind={t.value} /></div>
              <p className="mt-3 font-semibold">{t.name}</p>
              <p className="mt-1 text-sm text-ink-soft leading-snug">{t.blurb}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="card p-6 space-y-5">
        <h2 className="text-xl">The basics</h2>
        <label className="block"><span className="field-label">Page title</span>
          <input name="name" defaultValue={fund.name} required maxLength={100} className="input" />
          <span className="field-hint block">For example &ldquo;Lily&rsquo;s Fund for FOXG1 Research&rdquo;</span></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="field-label">Who this fund is for (first name)</span>
            <input name="beneficiaryName" defaultValue={fund.beneficiaryName} required maxLength={80} className="input" /></label>
          <label className="block"><span className="field-label">Diagnosis</span>
            <input name="diagnosis" defaultValue={fund.diagnosis} required maxLength={120} className="input" /></label>
        </div>
        <label className="block"><span className="field-label">One-line summary</span>
          <input name="tagline" defaultValue={fund.tagline} maxLength={220} className="input" placeholder="Shown under your title and when your page is shared" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="field-label">Fundraising goal</span>
            <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint">$</span>
              <input name="goal" inputMode="decimal" defaultValue={fund.goalCents ? (fund.goalCents / 100).toString() : ""} className="input pl-7" /></div></label>
          <label className="block"><span className="field-label">Hometown <span className="font-normal text-ink-faint">(optional)</span></span>
            <input name="location" defaultValue={fund.location ?? ""} maxLength={100} className="input" placeholder="Austin, Texas" /></label>
        </div>
      </section>

      <section className="card p-6 space-y-5">
        <h2 className="text-xl">Photo &amp; story</h2>
        <label className="block"><span className="field-label">Cover photo</span>
          <input name="cover" type="file" accept="image/png,image/jpeg,image/webp" className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-plum-soft file:px-4 file:py-2 file:font-semibold file:text-plum" />
          <span className="field-hint block">{fund.coverImageId ? "You have a photo. Upload a new one to replace it. " : ""}A wide, bright photo works best. JPG or PNG, up to 10 MB.</span></label>
        <label className="block"><span className="field-label">Your story</span>
          <textarea name="story" defaultValue={fund.story} maxLength={15000} className="input !min-h-72" placeholder={"Who is your child? What is everyday life like? What will this fund make possible?\n\nLeave a blank line between paragraphs."} /></label>
      </section>

      <section className="card p-6 space-y-5">
        <div>
          <h2 className="text-xl">Research partner <span className="text-base font-sans font-normal text-ink-faint">(optional)</span></h2>
          <p className="mt-1 text-sm text-ink-soft">If you&rsquo;re funding a project with a research partner, say so here. Donors like to know where their gift is going.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="field-label">Partner name</span>
            <input name="researchPartner" defaultValue={fund.researchPartner ?? ""} maxLength={120} className="input" placeholder="e.g. NARA" /></label>
          <label className="block"><span className="field-label">Link to learn more</span>
            <input name="researchUrl" type="url" defaultValue={fund.researchUrl ?? ""} maxLength={300} className="input" placeholder="https://" /></label>
        </div>
      </section>

      <div className="sticky bottom-0 -mx-5 md:mx-0 bg-cream/95 backdrop-blur border-t border-line md:border md:rounded-2xl px-5 py-4 flex flex-wrap items-center gap-4">
        <SubmitButton className="btn btn-plum" pendingText="Saving…">Save page</SubmitButton>
        <div className="flex-1 min-w-0"><FormMessage state={state} /></div>
      </div>
    </form>
  );
}
