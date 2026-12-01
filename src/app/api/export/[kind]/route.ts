import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dollars, toCsv } from "@/lib/csv";

/**
 * CSV exports. Families can export their own fund; staff can export one fund
 * or (without ?fundId) every fund at once.
 */
export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const fundId = new URL(req.url).searchParams.get("fundId");
  const user = await currentUser();
  if (!user) return new NextResponse("Not found", { status: 404 });

  if (user.role !== "ADMIN") {
    if (!fundId) return new NextResponse("Not found", { status: 404 });
    const m = await db.fundMember.findUnique({ where: { userId_fundId: { userId: user.id, fundId } } });
    if (!m) return new NextResponse("Not found", { status: 404 });
  }
  const where = fundId ? { fundId } : {};
  let csv: string;

  if (kind === "gifts") {
    const rows = await db.donation.findMany({ where: { ...where, status: { in: ["SUCCEEDED", "REFUNDED"] } }, include: { fund: true }, orderBy: { completedAt: "desc" } });
    csv = toCsv(
      ["Date", "Receipt", "Fund", "Donor", "Email", "Anonymous on page", "Gift", "Fees covered", "Total charged", "Status", "In honor of", "Message"],
      rows.map((d) => [d.completedAt ?? d.createdAt, d.receiptNumber, d.fund.name, d.donorName, d.donorEmail, d.isAnonymous ? "yes" : "no",
        dollars(d.amountCents), dollars(d.coverFeeCents), dollars(d.amountCents + d.coverFeeCents), d.status, d.inHonorOf, d.message]),
    );
  } else if (kind === "statement") {
    const rows = await db.ledgerEntry.findMany({ where, include: { fund: true }, orderBy: { createdAt: "asc" } });
    let running = 0;
    const balances = new Map<string, number>();
    csv = toCsv(
      ["Date", "Fund", "Type", "Description", "Amount", "Fund balance after"],
      rows.map((e) => {
        running = (balances.get(e.fundId) ?? 0) + e.amountCents;
        balances.set(e.fundId, running);
        return [e.createdAt, e.fund.name, e.type, e.description, dollars(e.amountCents), dollars(running)];
      }),
    );
  } else if (kind === "requests") {
    const rows = await db.disbursement.findMany({ where, include: { fund: true, submittedBy: true }, orderBy: { createdAt: "desc" } });
    csv = toCsv(
      ["Submitted", "Fund", "Type", "Payee", "Category", "Invoice #", "Amount", "Status", "Paid on", "Payment ref", "Submitted by", "Description"],
      rows.map((d) => [d.createdAt, d.fund.name, d.type, d.payee, d.category, d.invoiceNumber, dollars(d.amountCents), d.status, d.paidAt, d.paymentRef, d.submittedBy.name, d.description]),
    );
  } else {
    return new NextResponse("Not found", { status: 404 });
  }

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rare-village-${kind}-${stamp}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
