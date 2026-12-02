/**
 * Sample data for local development and demos.
 *  - Rare Village's real funds are imported from prisma/data (public pages).
 *  - Three FICTIONAL funds with made-up gifts and invoices are created
 *    unpublished, so the family portal and staff admin have history to show
 *    without fake activity appearing on any real fund's page.
 *   npm run db:seed
 * Creates two logins (password from SEED_PASSWORD, default "village-demo-2026"):
 *   staff@example.org   (Rare Village staff / admin)
 *   family@example.org  (a family with two funds' worth of history)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { importRareVillageFunds } from "./import-rarevillage";

const db = new PrismaClient();
const PASSWORD = process.env.SEED_PASSWORD ?? "village-demo-2026";

if (process.env.NODE_ENV === "production" && process.env.ALLOW_SEED !== "true") {
  console.error("Refusing to seed a production database. Set ALLOW_SEED=true if you really mean it.");
  process.exit(1);
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000);
let receipt = 1000;

const FIRST = ["Maya", "Jordan", "Priya", "Sam", "Elena", "Marcus", "Grace", "Tom", "Aisha", "Ben", "Rosa", "Kevin", "Hannah", "Luis", "Nora", "Dev"];
const LAST = ["Alvarez", "Chen", "Okafor", "Patel", "Murphy", "Nguyen", "Brooks", "Silva", "Kim", "Walsh"];
const NOTES = [
  "Sending so much love to your family.",
  "We think about you every day. Keep going.",
  "From all of us at the office, rooting for you!",
  null, null,
  "So proud to be part of your village.",
  "For the research, and for hope.",
  null,
];

async function main() {
  await db.$transaction([
    db.auditLog.deleteMany(), db.emailLog.deleteMany(), db.coachMessage.deleteMany(), db.fundMessage.deleteMany(), db.storedFile.deleteMany(), db.ledgerEntry.deleteMany(), db.donation.deleteMany(),
    db.disbursement.deleteMany(), db.milestone.deleteMany(), db.fundUpdate.deleteMany(), db.application.deleteMany(),
    db.fundMember.deleteMany(), db.fund.deleteMany(), db.session.deleteMany(), db.loginAttempt.deleteMany(), db.user.deleteMany(),
  ]);

  const hash = await bcrypt.hash(PASSWORD, 12);
  await db.user.create({ data: { email: "staff@example.org", name: "Rare Village Staff", role: "ADMIN", passwordHash: hash } });
  const family = await db.user.create({ data: { email: "family@example.org", name: "Rachel Bennett", role: "FAMILY", passwordHash: hash } });
  const applicant = await db.user.create({ data: { email: "applicant@example.org", name: "Daniel Ortiz", role: "FAMILY", passwordHash: hash } });

  const funds = [
    {
      slug: "team-lily", name: "Team Lily: Hope for FOXG1", beneficiaryName: "Lily", diagnosis: "FOXG1 syndrome", template: "JOURNEY" as const,
      tagline: "Lily is four, loves bath time and the color yellow, and is the reason we're helping fund the first FOXG1 gene therapy study.",
      location: "Austin, Texas", goalCents: 250_000_00, researchPartner: "NARA", researchUrl: "https://rarevillage.org",
      story: "Lily was diagnosed with FOXG1 syndrome when she was eleven months old. We had never heard of it. Most of her doctors hadn't either.\n\nFOXG1 affects how the brain develops. Lily doesn't walk or talk yet, but she laughs with her whole body, and she lets us know exactly what she thinks of her big brother's singing.\n\nThere is no treatment today. There is a research team ready to start a natural history study. That's the groundwork any future therapy needs. This fund pays for that study, and for the therapies that help Lily right now.\n\nThank you for being part of Lily's village.",
      members: [family.id], gifts: 60, avg: 1_500_00,
      milestones: [
        ["Natural history study protocol written", "The research plan every future trial will be built on.", 40_000_00, true],
        ["First 10 families enrolled", "Data collection begins at two clinical sites.", 120_000_00, false],
        ["Gene therapy feasibility study", "Lab work to test whether a gene therapy approach can work for FOXG1.", 250_000_00, false],
      ],
      paid: [["University research lab", "Research", 32_500_00], ["Pediatric therapy center", "Therapy", 2_400_00]],
      pending: [["Adaptive equipment supplier", "Equipment", 1_850_00]],
    },
    {
      slug: "owens-light", name: "Owen's Light", beneficiaryName: "Owen", diagnosis: "CLN3 Batten disease", template: "STORY" as const,
      tagline: "Owen is nine. He loves trains, his dog Biscuit and loud music. We're fighting to keep his world bright.",
      location: "Columbus, Ohio", goalCents: 150_000_00, researchPartner: null, researchUrl: null,
      story: "Owen's eyesight started to change when he was six. Two years and many appointments later, we learned he has CLN3 Batten disease.\n\nOwen hasn't changed. He's the same kid who knows every train line in Ohio and dances in the kitchen. This fund pays for his care team, travel to a specialty clinic and equipment as his needs change.",
      members: [family.id], gifts: 24, avg: 400_00,
      milestones: [["Travel to specialty clinic covered for the year", "", 15_000_00, false]],
      paid: [["Specialty clinic travel", "Travel for care", 3_200_00]], pending: [],
    },
    {
      slug: "june-and-the-village", name: "June & the Village", beneficiaryName: "June", diagnosis: "SYNGAP1-related disorder", template: "SIMPLE" as const,
      tagline: "Helping June get the therapy and communication device that let her be heard.",
      location: "Portland, Oregon", goalCents: 40_000_00, researchPartner: null, researchUrl: null,
      story: "June is six and has SYNGAP1-related disorder. A communication device and steady speech therapy have opened up her world. Insurance covers part of it. This fund covers the rest.",
      members: [], gifts: 15, avg: 90_00, milestones: [], paid: [], pending: [],
    },
  ];

  for (const f of funds) {
    const fund = await db.fund.create({
      data: {
        slug: f.slug, name: f.name, beneficiaryName: f.beneficiaryName, diagnosis: f.diagnosis, template: f.template, tagline: f.tagline,
        location: f.location, goalCents: f.goalCents, researchPartner: f.researchPartner, researchUrl: f.researchUrl, story: f.story,
        published: false, members: { create: f.members.map((userId) => ({ userId })) },
      },
    });

    for (let i = 0; i < f.gifts; i++) {
      const name = `${FIRST[(i * 7 + f.slug.length) % FIRST.length]} ${LAST[(i * 3) % LAST.length]}`;
      const amount = Math.round((f.avg * (0.25 + ((i * 37) % 100) / 40)) / 500) * 500 || 2500;
      const when = daysAgo(f.gifts - i + ((i * 13) % 5));
      const anon = i % 6 === 0;
      const d = await db.donation.create({
        data: {
          fundId: fund.id, amountCents: amount, coverFeeCents: i % 3 ? Math.round(amount * 0.03 + 30) : 0, donorName: name,
          donorEmail: `${name.toLowerCase().replace(" ", ".")}@example.com`, isAnonymous: anon, message: NOTES[i % NOTES.length],
          status: "SUCCEEDED", receiptNumber: `RV-2026-S${receipt++}`, createdAt: when, completedAt: when, stripeSessionId: `seed_${fund.slug}_${i}`,
        },
      });
      await db.ledgerEntry.create({
        data: { fundId: fund.id, type: "DONATION", amountCents: amount, description: `Gift from ${anon ? "an anonymous donor" : name}`, donationId: d.id, createdAt: when },
      });
    }

    for (const [i, [title, description, target, reached]] of f.milestones.entries()) {
      await db.milestone.create({ data: { fundId: fund.id, title: title as string, description: description as string, targetCents: target as number, reachedAt: reached ? daysAgo(20) : null, sortOrder: i } });
    }

    const submitter = f.members[0] ?? family.id;
    for (const [payee, category, amount] of f.paid) {
      const paidAt = daysAgo(10 + (amount as number) % 7);
      const d = await db.disbursement.create({
        data: {
          fundId: fund.id, type: "INVOICE", status: "PAID", payee: payee as string, category: category as string, amountCents: amount as number,
          description: `Sample ${String(category).toLowerCase()} invoice`, submittedById: submitter, paidAt, paymentRef: `CHK-${4000 + (amount as number) % 900}`, createdAt: daysAgo(18),
        },
      });
      await db.ledgerEntry.create({ data: { fundId: fund.id, type: "DISBURSEMENT", amountCents: -(amount as number), description: `Paid invoice: ${payee}`, disbursementId: d.id, createdAt: paidAt } });
    }
    for (const [payee, category, amount] of f.pending) {
      await db.disbursement.create({
        data: { fundId: fund.id, type: "INVOICE", status: "SUBMITTED", payee: payee as string, category: category as string, amountCents: amount as number, description: "Gait trainer for home use. Quote attached.", submittedById: submitter, dueDate: daysAgo(-14) },
      });
    }

    if (f.slug === "team-lily") {
      await db.fundMessage.createMany({
        data: [
          { fundId: fund.id, senderName: "Carla Mendez", senderEmail: "carla.mendez@example.com", body: "I work at a biotech company with a matching gift program. Happy to submit Lily's fund. Is there anything special I should put in the form?", createdAt: daysAgo(1) },
          { fundId: fund.id, senderName: "Pastor Dan Hughes", senderEmail: "dan.hughes@example.com", body: "Our congregation would love to hold a bake sale for Lily next month. Could we talk about how to send the money in?", createdAt: daysAgo(4), readAt: daysAgo(3) },
        ],
      });
      await db.fundUpdate.create({ data: { fundId: fund.id, title: "The study protocol is done", body: "Thanks to you, the research team finished the natural history study protocol this month. Next up: getting the first families enrolled.\n\nLily celebrated with an extra-long bath.", createdAt: daysAgo(12) } });
    }
  }

  await db.application.create({
    data: {
      userId: applicant.id, status: "SUBMITTED", fundName: "Mateo's Mission", beneficiaryName: "Mateo", relationship: "Father",
      diagnosis: "Alternating hemiplegia of childhood", diagnosisDetail: "Mateo is three. He has episodes of paralysis that can last for hours. We see a specialist two states away.",
      purpose: "Travel to the specialist, an EEG-capable home monitor and contributing to research on ATP1A3.", goalCents: 60_000_00,
      phone: "(555) 010-2234", city: "Denver", state: "Colorado", agreedToTerms: true, signatureName: "Daniel Ortiz", signedAt: daysAgo(2), signedIp: "127.0.0.1",
    },
  });

  await importRareVillageFunds(db);
  console.log(`Seeded. Sign in with staff@example.org or family@example.org, password: ${PASSWORD}`);
}

main().finally(() => db.$disconnect());
