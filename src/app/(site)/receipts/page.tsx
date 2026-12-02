import { LookupForm } from "./ReceiptForms";

export const metadata = { title: "Find my receipts" };

export default function ReceiptsPage() {
  return (
    <div className="mx-auto max-w-xl px-5 py-16">
      <h1 className="text-4xl">Find my receipts</h1>
      <p className="mt-3 text-ink-soft leading-relaxed">
        Need a receipt for your taxes? Enter the email you used when you gave. We&rsquo;ll send a list of every gift you&rsquo;ve made
        to a Rare Village fund, with receipt numbers.
      </p>
      <div className="card mt-8 p-6"><LookupForm /></div>
      <p className="mt-6 text-sm text-ink-faint">
        Gave by check or wire? Those receipts come from the Rare Village team. Contact info@rarevillage.org.
      </p>
    </div>
  );
}
