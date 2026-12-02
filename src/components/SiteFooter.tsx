import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-sand/60">
      <div className="mx-auto max-w-6xl px-5 py-12 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <p className="font-serif text-xl">No family should face a rare diagnosis alone.</p>
          <p className="mt-3 text-sm text-ink-soft leading-relaxed">
            Rare Village is a 501(c)(3) nonprofit and fiscal sponsor. Gifts are tax-deductible to the extent allowed by law,
            and 100% of every gift goes to the family's fund.
          </p>
        </div>
        <div className="text-sm space-y-2.5">
          <p className="font-semibold">Give</p>
          <Link className="block text-ink-soft hover:text-ink" href="/funds">Find a family</Link>
          <Link className="block text-ink-soft hover:text-ink" href="/how-it-works">Where your gift goes</Link>
          <Link className="block text-ink-soft hover:text-ink" href="/receipts">Find my receipts</Link>
        </div>
        <div className="text-sm space-y-2.5">
          <p className="font-semibold">Families</p>
          <Link className="block text-ink-soft hover:text-ink" href="/apply">Apply for fiscal sponsorship</Link>
          <Link className="block text-ink-soft hover:text-ink" href="/login">Family portal sign in</Link>
          <a className="block text-ink-soft hover:text-ink" href="https://rarevillage.org">rarevillage.org</a>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-5 pb-8 text-xs text-ink-faint">© {new Date().getFullYear()} Rare Village Foundation</div>
    </footer>
  );
}
