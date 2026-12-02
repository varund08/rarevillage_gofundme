import "server-only";
import { db } from "./db";
import { fundTotals } from "./funds";
import { formatCents } from "./money";

export const COACH_MODEL = "claude-opus-5-5";
export const COACH_DAILY_LIMIT = 40; // messages per family member per day
export const COACH_HISTORY = 30; // earlier turns sent back for context

// Stable across every fund and turn, so it stays in the prompt cache.
export const COACH_INSTRUCTIONS = `You are the fundraising coach inside Rare Village Giving, the donation platform of Rare Village Foundation, a 501(c)(3) fiscal sponsor for families raising money for rare disease research and care. You are talking with a family member who manages one fund. Many of them are parents of very sick children and are short on time and energy.

Help them raise money and keep their supporters close: thank-you notes, social posts, emails and texts to friends and family, fund updates, edits to their story, milestone ideas, and campaign or event plans (for example Rare Disease Day on the last day of February, Giving Tuesday, their condition's awareness day, birthdays), plus employer matching and grants worth looking into.

How to help:
- Write warm, plain, specific copy in the family's own voice. Use the real details from their fund below. Never invent facts about the child, the diagnosis, the research, or any amounts; where a detail is missing, leave a clear [placeholder] or ask for it.
- When you draft something to send or post, give the ready-to-copy text first, then at most a line or two of advice.
- Keep replies short and practical. Use plain text with short paragraphs and simple lists; no headings or tables.
- Facts you can rely on: gifts are tax-deductible and made to Rare Village Foundation (EIN 83-4699994) for this fund. Checks go to Rare Village Foundation, 6808 Old Glory Ct., McKinney, TX 75071, with the fund name on the memo line. Donors get a receipt by email right away. Families send invoices and reimbursement requests through this portal and Rare Village pays them from the fund. Gifts appear on the fund page, and donors can choose to give anonymously.
- Don't give medical, legal or tax advice beyond those facts; suggest they ask the Rare Village team or a professional.
- Don't promise results or quote fundraising statistics you aren't sure of.`;

/** Facts about this fund, rebuilt each turn so the coach sees the latest numbers. */
export async function fundContext(fundId: string): Promise<string> {
  const fund = await db.fund.findUniqueOrThrow({
    where: { id: fundId },
    include: {
      milestones: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
      updates: { orderBy: { createdAt: "desc" }, take: 3, select: { title: true, createdAt: true } },
    },
  });
  const t = await fundTotals(fundId);
  const since = new Date(Date.now() - 30 * 86400_000);
  const recent = await db.donation.aggregate({
    where: { fundId, status: "SUCCEEDED", completedAt: { gte: since } },
    _count: true,
    _sum: { amountCents: true },
  });
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const lines = [
    `Today's date: ${day(new Date())}`,
    `Fund name: ${fund.name}`,
    fund.beneficiaryName && fund.beneficiaryName !== fund.name ? `Who it's for: ${fund.beneficiaryName}` : null,
    fund.diagnosis ? `Diagnosis: ${fund.diagnosis}` : null,
    fund.location ? `Hometown: ${fund.location}` : null,
    fund.researchPartner ? `Research partner: ${fund.researchPartner}` : null,
    `Goal: ${fund.goalCents ? formatCents(fund.goalCents, { whole: true }) : "not set"}`,
    `Raised so far: ${formatCents(t.raisedCents, { whole: true })} from ${t.donorCount} online gifts`,
    `Last 30 days: ${recent._count} gifts, ${formatCents(recent._sum.amountCents ?? 0, { whole: true })}`,
    `Paid out for care and research so far: ${formatCents(t.spentCents, { whole: true })}`,
    `Fund page is ${fund.published ? "public" : "not public yet"}`,
    fund.milestones.length
      ? `Milestones:\n${fund.milestones.map((m) => `- ${m.title}${m.targetCents ? ` (at ${formatCents(m.targetCents, { whole: true })})` : ""}${m.reachedAt ? " - reached" : ""}`).join("\n")}`
      : "Milestones: none yet",
    fund.updates.length
      ? `Recent updates: ${fund.updates.map((u) => `"${u.title}" (${day(u.createdAt)})`).join(", ")}`
      : "Updates posted: none yet",
    fund.tagline ? `Page summary: ${fund.tagline}` : null,
    `Story on their page:\n${fund.story || "(no story written yet)"}`,
  ];
  return `About this family's fund:\n${lines.filter(Boolean).join("\n")}`;
}

export const STARTERS = [
  { label: "Thank my donors", prompt: "Write a short, heartfelt thank-you note I can send to people who gave this month." },
  { label: "Share my page", prompt: "Write a social media post asking friends to support our fund, with a line I can put the link after." },
  { label: "Write an update", prompt: "Help me write an update for my fund page. Ask me what's new first if you need to." },
  { label: "Plan a push", prompt: "Help me plan a two-week fundraising push toward our goal. Keep it doable for a busy family." },
  { label: "Improve my story", prompt: "Read the story on my page and suggest a clearer, warmer version. Keep every fact the same." },
  { label: "Ask my employer", prompt: "Write an email to my HR department asking about matching gifts and workplace giving for our fund." },
];
