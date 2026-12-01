import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ApplicationForm } from "./ApplicationForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Apply for a fund" };

export default async function ApplyPage() {
  const user = await currentUser();
  const pendingApp = user ? await db.application.findFirst({ where: { userId: user.id, status: "SUBMITTED" } }) : null;
  const draft = user ? await db.application.findFirst({ where: { userId: user.id, status: "DRAFT" } }) : null;

  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <p className="eyebrow">Fiscal sponsorship</p>
      <h1 className="mt-3 text-4xl md:text-5xl">Start a fund with Rare Village</h1>
      <p className="mt-4 text-lg text-ink-soft leading-relaxed">
        As your fiscal sponsor, Rare Village holds the gifts people make for your family. That makes their gifts tax-deductible. We pay
        your invoices and reimbursements from the fund. You get a fundraising page and a portal where you can always see where things stand.
      </p>

      {!user ? (
        <div className="card mt-10 p-8">
          <h2 className="text-2xl">First, create your family account</h2>
          <p className="mt-2 text-ink-soft">Your account keeps your application safe, and you&rsquo;ll use it later to manage your fund.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/signup?next=/apply" className="btn btn-primary">Create an account</Link>
            <Link href="/login?next=/apply" className="btn btn-ghost">I already have one</Link>
          </div>
        </div>
      ) : pendingApp ? (
        <div className="card mt-10 p-8">
          <h2 className="text-2xl">We have your application</h2>
          <p className="mt-2 text-ink-soft">Thank you. We&rsquo;re reviewing <strong>{pendingApp.fundName}</strong> and will be in touch soon.</p>
          <Link href="/dashboard" className="btn btn-navy mt-6">Go to your portal</Link>
        </div>
      ) : (
        <div className="card mt-10 p-6 md:p-10">
          <ApplicationForm draft={draft} userName={user.name} />
        </div>
      )}
    </div>
  );
}
