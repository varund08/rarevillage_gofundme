import Link from "next/link";

export const metadata = { title: "How it works" };

export default function HowItWorks() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">How it works</p>
      <h1 className="mt-3 text-4xl md:text-5xl">Your gift is easy to follow, from donation to payment.</h1>
      <div className="mt-12 space-y-12 text-[1.05rem] leading-relaxed text-ink/90">
        <section>
          <h2 className="text-2xl">When you give</h2>
          <p className="mt-3">
            You pay on Stripe&rsquo;s secure checkout. We never see or store your card number. The gift goes to Rare Village
            Foundation, a 501(c)(3), and is set aside in that family&rsquo;s fund. You get a receipt right away for your taxes.
          </p>
          <p className="mt-3">
            You can choose to cover the card processing cost so the family gets every dollar of your gift. Rare Village takes no
            platform fee.
          </p>
        </section>
        <section>
          <h2 className="text-2xl">When the family needs something</h2>
          <p className="mt-3">
            Families send us invoices through their portal, from a research lab, a specialist or an equipment supplier, or receipts
            for approved costs they&rsquo;ve already paid. Our team reviews each one and pays it from the fund.
          </p>
        </section>
        <section>
          <h2 className="text-2xl">Where the money goes</h2>
          <p className="mt-3">
            Each family page shows how much has been raised, what it has paid for by category, and what&rsquo;s still available.
            Families see every gift and every payment in their portal as it happens.
          </p>
        </section>
      </div>
      <div className="mt-14 flex flex-wrap gap-3">
        <Link href="/funds" className="btn btn-primary">Find a family to support</Link>
        <Link href="/apply" className="btn btn-ghost">Apply for a fund</Link>
      </div>
    </div>
  );
}
