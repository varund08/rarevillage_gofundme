-- AlterTable
ALTER TABLE "Fund" ADD COLUMN     "coverIsLogo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "legacyCampaignId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Fund_legacyCampaignId_key" ON "Fund"("legacyCampaignId");

