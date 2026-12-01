/**
 * Import Rare Village's existing funds (from rarevillage.org/our-village, Dec 2026)
 * as published fund pages.
 *
 *   npx tsx prisma/import-rarevillage.ts
 *
 * Safe to run more than once: funds are matched on their GoFundMe Pro campaign
 * id. Re-running refreshes page content but never adds a second opening balance.
 *
 * The "raised so far" figure is APPROXIMATE (goal x the percentage shown on
 * rarevillage.org). Replace it with exact totals from a GoFundMe Pro export
 * before launch.
 */
import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import path from "node:path";

type Row = {
  legacyCampaignId: string;
  name: string;
  slug: string;
  goalCents: number;
  approxRaisedCents: number;
  story: string;
  tagline: string;
  cover: string | null;
  coverIsLogo: boolean;
};

export async function importRareVillageFunds(db: PrismaClient) {
  const dir = path.join(__dirname, "data");
  const { funds } = JSON.parse(readFileSync(path.join(dir, "rarevillage-funds.json"), "utf8")) as { funds: Row[] };
  let created = 0;

  for (const r of funds) {
    const existing = await db.fund.findUnique({ where: { legacyCampaignId: r.legacyCampaignId } });

    let coverImageId: string | null = existing?.coverImageId ?? null;
    if (r.cover && !coverImageId) {
      const data = readFileSync(path.join(dir, "fund-images", r.cover));
      const file = await db.storedFile.create({
        data: {
          filename: r.cover,
          mimeType: r.cover.endsWith(".png") ? "image/png" : "image/jpeg",
          size: data.length,
          data,
          isPublic: true,
          uploadedById: "import",
        },
      });
      coverImageId = file.id;
    }

    const page = {
      name: r.name,
      beneficiaryName: r.name,
      diagnosis: "",
      tagline: r.tagline,
      story: r.story,
      goalCents: r.goalCents,
      coverImageId,
      coverIsLogo: r.coverIsLogo,
    };

    if (existing) {
      await db.fund.update({ where: { id: existing.id }, data: page });
      continue;
    }

    let slug = r.slug;
    for (let i = 2; await db.fund.findUnique({ where: { slug } }); i++) slug = `${r.slug}-${i}`;

    const fund = await db.fund.create({
      data: { ...page, slug, legacyCampaignId: r.legacyCampaignId, published: true, template: "STORY" },
    });
    if (coverImageId) await db.storedFile.update({ where: { id: coverImageId }, data: { fundId: fund.id } });
    if (r.approxRaisedCents > 0) {
      await db.ledgerEntry.create({
        data: {
          fundId: fund.id,
          type: "DONATION",
          amountCents: r.approxRaisedCents,
          description: "Raised on GoFundMe Pro before the move (approximate, to be replaced with exact totals)",
        },
      });
    }
    created++;
  }
  console.log(`Rare Village funds: ${created} created, ${funds.length - created} refreshed.`);
}

if (require.main === module) {
  const db = new PrismaClient();
  importRareVillageFunds(db).finally(() => db.$disconnect());
}
