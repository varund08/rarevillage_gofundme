import "server-only";
import { db } from "./db";

/**
 * Sends email through Resend (https://resend.com) when RESEND_API_KEY is set.
 * Without a key, emails are recorded in EmailLog with status LOGGED so the
 * flow can be demoed and checked in Admin -> Email outbox.
 *
 * Every email, sent or not, is written to EmailLog.
 */
export type Email = {
  kind: "receipt" | "fund_message" | "receipt_lookup";
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  donationId?: string;
};

export function emailConfigured() {
  return !!process.env.RESEND_API_KEY;
}

export async function sendEmail(e: Email): Promise<{ ok: boolean }> {
  const base = { kind: e.kind, to: e.to, replyTo: e.replyTo ?? null, subject: e.subject, text: e.text, html: e.html, donationId: e.donationId ?? null };
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    await db.emailLog.create({ data: { ...base, status: "LOGGED" } });
    return { ok: true };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "Rare Village Foundation <giving@rarevillage.org>",
        to: [e.to],
        subject: e.subject,
        text: e.text,
        html: e.html,
        ...(e.replyTo && { reply_to: e.replyTo }),
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) throw new Error(body.message ?? `HTTP ${res.status}`);
    await db.emailLog.create({ data: { ...base, status: "SENT", providerId: body.id ?? null } });
    return { ok: true };
  } catch (err) {
    await db.emailLog.create({ data: { ...base, status: "FAILED", error: String((err as Error).message).slice(0, 500) } });
    return { ok: false };
  }
}

// ---------- Templates ----------

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const ORG = {
  name: "Rare Village Foundation",
  ein: "83-4699994",
  address: "6808 Old Glory Ct., McKinney, TX 75071",
};

export function layout(title: string, bodyHtml: string) {
  return `<!doctype html><html><body style="margin:0;background:#fcf9f7;font-family:Arial,Helvetica,sans-serif;color:#1f2f45">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e8e0d9;border-radius:14px">
<tr><td style="padding:28px 32px 8px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#1b8c77;font-weight:bold">Rare Village Giving</td></tr>
<tr><td style="padding:0 32px 28px">
<h1 style="font-size:22px;color:#1f4373;margin:8px 0 16px">${escapeHtml(title)}</h1>
${bodyHtml}
</td></tr></table>
<p style="font-size:12px;color:#8a929d;margin-top:16px">${ORG.name} · ${ORG.address} · EIN ${ORG.ein}</p>
</td></tr></table></body></html>`;
}

type ReceiptData = {
  donorName: string;
  receiptNumber: string;
  date: Date;
  fundName: string;
  amountCents: number;
  coverFeeCents: number;
};

const usd = (c: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(c / 100);
const longDate = (d: Date) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export function receiptEmail(r: ReceiptData) {
  const first = r.donorName.split(" ")[0] || "friend";
  const rows: [string, string][] = [
    ["Receipt no.", r.receiptNumber],
    ["Date", longDate(r.date)],
    ["Fund", r.fundName],
    ["Gift", usd(r.amountCents)],
    ...(r.coverFeeCents > 0 ? ([["Processing covered", usd(r.coverFeeCents)]] as [string, string][]) : []),
    ["Total charged", usd(r.amountCents + r.coverFeeCents)],
  ];
  const legal = `${ORG.name} is a 501(c)(3) public charity (EIN ${ORG.ein}). No goods or services were provided in exchange for this gift. Please keep this receipt for your tax records.`;
  const subject = `Your receipt for your gift to ${r.fundName}`;
  const text = [
    `Thank you, ${first}.`,
    ``,
    `Your gift to ${r.fundName} has been received.`,
    ``,
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ``,
    legal,
  ].join("\n");
  const html = layout(
    `Thank you, ${first}.`,
    `<p style="font-size:15px;line-height:1.6;margin:0 0 18px">Your gift to <strong>${escapeHtml(r.fundName)}</strong> has been received. Here is your receipt.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;border-top:1px solid #f4eee9">
${rows.map(([k, v]) => `<tr><td style="padding:9px 0;color:#55606f;border-bottom:1px solid #f4eee9">${escapeHtml(k)}</td><td align="right" style="padding:9px 0;border-bottom:1px solid #f4eee9;font-weight:bold">${escapeHtml(v)}</td></tr>`).join("")}
</table>
<p style="font-size:12px;line-height:1.6;color:#8a929d;margin:18px 0 0">${escapeHtml(legal)}</p>`,
  );
  return { subject, text, html };
}

export function fundMessageEmail(m: { fundName: string; senderName: string; senderEmail: string; body: string; portalUrl: string }) {
  const subject = `New message for ${m.fundName} from ${m.senderName}`;
  const text = `${m.senderName} (${m.senderEmail}) sent a message to ${m.fundName}:\n\n${m.body}\n\nReply to this email to answer ${m.senderName} directly. You can also see all messages in your portal: ${m.portalUrl}`;
  const html = layout(
    `A message for ${m.fundName}`,
    `<p style="font-size:14px;color:#55606f;margin:0 0 12px">From <strong style="color:#1f2f45">${escapeHtml(m.senderName)}</strong> &lt;${escapeHtml(m.senderEmail)}&gt;</p>
<div style="font-size:15px;line-height:1.6;white-space:pre-wrap;background:#fcf9f7;border-radius:10px;padding:14px 16px">${escapeHtml(m.body)}</div>
<p style="font-size:13px;line-height:1.6;color:#55606f;margin:18px 0 0">Reply to this email to answer ${escapeHtml(m.senderName)} directly. Your own email address is never shown on your page. <a href="${escapeHtml(m.portalUrl)}" style="color:#1b8c77">Open your portal</a></p>`,
  );
  return { subject, text, html };
}
