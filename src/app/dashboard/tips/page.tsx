import { PageTitle } from "@/components/PortalShell";

export const metadata = { title: "Fundraising tips" };

const TIPS = [
  ["Lead with a photo of your child being a kid", "Not in a hospital bed. A smile, a favorite toy, a day at the park. People give to a person, not a diagnosis."],
  ["Explain the diagnosis in one sentence", "Most donors have never heard of it. Something like \"It affects how the brain develops, and only a few hundred children are known to have it\" is enough."],
  ["Say exactly what the money does", "\"$40,000 funds the first year of a natural history study\" works better than \"help us fund research.\" Add it as a milestone so people can watch it fill up."],
  ["Ask your first 10 people personally", "A text to close family and friends before you post anywhere gets the page moving. Pages with early gifts get far more support."],
  ["Post an update every few weeks", "Short is fine. When you post updates, donors come back and often give again."],
  ["Thank people by name", "Your Gifts page shows everyone, even people who gave anonymously. A quick thank-you note makes it more likely they'll share."],
  ["Plan around rare disease moments", "Rare Disease Day (the last day of February), your condition's awareness day, birthdays and Giving Tuesday are natural times to share."],
  ["Ask about employer matching", "Many employers match gifts to 501(c)(3) charities. Remind donors to check. It can double a gift."],
];

export default function TipsPage() {
  return (
    <>
      <PageTitle title="Fundraising tips" sub="What tends to help families in our village raise more, with less stress." />
      <ol className="grid gap-4 md:grid-cols-2 max-w-5xl">
        {TIPS.map(([title, body], i) => (
          <li key={title} className="card p-6">
            <p className="font-serif text-2xl text-coral/80">{String(i + 1).padStart(2, "0")}</p>
            <h2 className="mt-2 font-sans font-semibold text-lg">{title}</h2>
            <p className="mt-2 text-ink-soft leading-relaxed">{body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-8 text-sm text-ink-soft">Have a question that isn&rsquo;t here? Reach out to the Rare Village team any time.</p>
    </>
  );
}
