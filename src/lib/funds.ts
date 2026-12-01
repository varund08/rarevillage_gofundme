import "server-only";
import { db } from "./db";

export type FundTotals = {
  raisedCents: number; // all succeeded gifts (net of refunds)
  spentCents: number; // paid invoices + reimbursements
  adjustmentsCents: number;
  balanceCents: number; // what's available right now
  pendingCents: number; // submitted/approved but not yet paid
  donorCount: number;
};

export async function fundTotals(fundId: string): Promise<FundTotals> {
  const [byType, pending, donorCount] = await Promise.all([
    db.ledgerEntry.groupBy({ by: ["type"], where: { fundId }, _sum: { amountCents: true } }),
    db.disbursement.aggregate({
      where: { fundId, status: { in: ["SUBMITTED", "APPROVED"] } },
      _sum: { amountCents: true },
    }),
    db.donation.count({ where: { fundId, status: "SUCCEEDED" } }),
  ]);
  const sum = (t: string) => byType.find((r) => r.type === t)?._sum.amountCents ?? 0;
  const raised = sum("DONATION") + sum("REFUND");
  const spent = -sum("DISBURSEMENT");
  const adj = sum("ADJUSTMENT");
  return {
    raisedCents: raised,
    spentCents: spent,
    adjustmentsCents: adj,
    balanceCents: raised - spent + adj,
    pendingCents: pending._sum.amountCents ?? 0,
    donorCount,
  };
}

/** Totals for many funds at once (for listings). */
export async function raisedByFund(fundIds: string[]) {
  const rows = await db.ledgerEntry.groupBy({
    by: ["fundId"],
    where: { fundId: { in: fundIds }, type: { in: ["DONATION", "REFUND"] } },
    _sum: { amountCents: true },
  });
  return new Map(rows.map((r) => [r.fundId, r._sum.amountCents ?? 0]));
}

export async function myFunds(userId: string) {
  return db.fund.findMany({
    where: { members: { some: { userId } } },
    orderBy: { createdAt: "asc" },
  });
}
