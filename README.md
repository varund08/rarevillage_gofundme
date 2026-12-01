# Rare Village Giving

Rare Village's own donation and fiscal-sponsorship platform, replacing GoFundMe Pro.

- **Donors** find a family, give through Stripe Checkout and get a tax receipt right away.
- **Families** apply online (this replaces the signed PDF), build their page from a template, and send in invoices and reimbursements. They can see their live balance, every gift and every payment at any hour.
- **Rare Village staff** review applications, approve and pay invoices, record checks and wires, and export everything to CSV.

## Stack

Next.js 15 (App Router, server actions) · Postgres + Prisma · Stripe Checkout · Tailwind CSS 4. Built for Vercel.

## Run locally

```bash
cp .env.example .env          # point DATABASE_URL / DIRECT_URL at a local Postgres
npm install
npx prisma migrate deploy
npm run db:seed               # fictional sample families
npm run dev
```

Sample logins (password `village-demo-2026`): `staff@example.org` (admin), `family@example.org` (family with two funds), `applicant@example.org` (has an application waiting for review).

If `STRIPE_SECRET_KEY` is empty and `DEMO_PAYMENTS=true`, the donate button records a fake gift so you can click through the flow. Demo payments are switched off in production builds.

## Deploy to Vercel

1. Create a Postgres database (Neon, Supabase or Vercel Postgres). Set `DATABASE_URL` (pooled) and `DIRECT_URL` (direct).
2. Set `APP_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `STRIPE_FEE_PERCENT` in Vercel. Use `sk_test_…` keys until launch.
3. In Stripe, add a webhook endpoint `https://<APP_URL>/api/stripe/webhook` for these events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`.
4. Vercel runs `vercel-build`, which applies migrations and then builds.
5. Create the first staff account by running `npm run create-admin -- you@rarevillage.org "Your Name"` against the production `DATABASE_URL`.
6. Point a subdomain such as `giving.rarevillage.org` at Vercel in GoDaddy. Then link the Donate button on the WordPress site to it.

## How the money works

- **Rare Village's Stripe account holds the money.** Payouts go to Rare Village's bank account. This app never sees card numbers. Checkout is hosted by Stripe.
- **All amounts are integer cents.**
- **A fund's balance is the sum of its `LedgerEntry` rows.** The ledger is append-only, and the app never edits or deletes an entry. To fix a mistake, staff record a correction entry, so the history always explains the balance.
- **A gift is credited only by a signed Stripe webhook** or by checking the session with Stripe directly. The amount charged is compared against what was requested. A unique key per donation makes sure a gift can't be credited twice.
- **Invoices go Submitted → Approved → Paid.** "Paid" writes the ledger entry in a serializable transaction. It refuses to overdraw a fund unless staff explicitly tick "pay anyway".

## Security notes

- Sessions are random 256-bit tokens in httpOnly, SameSite cookies. Only the SHA-256 of each token is stored.
- Passwords are hashed with bcrypt (cost 12).
- Logins are rate-limited per email (8 failures) and per IP (30) every 15 minutes.
- Every private read or write goes through `requireFundAccess` / `requireAdmin` (`src/lib/auth.ts`). Families can only reach their own funds.
- Uploads are checked by their actual file bytes: PDF, JPG, PNG and WebP only, 10 MB maximum. Invoices and receipts are private. They are served only after an access check, and anyone else gets a 404.
- CSV exports neutralize spreadsheet formulas.
- Security headers include CSP, HSTS, `frame-ancestors 'none'` and nosniff (`next.config.ts`).
- An audit log records sign-ins, approvals, payments, ledger entries and page edits.
- Server actions get Next.js's built-in Origin check against CSRF.

## Before launch (not in this MVP)

- Email: receipts to donors, alerts to families when an invoice is paid, password reset. Suggested provider: Resend or Postmark.
- Two-factor authentication for staff accounts.
- Move file storage from Postgres to a private S3 or R2 bucket once volume grows.
- Use Rare Village's real logo, colors, photos and fiscal sponsorship agreement text. The current agreement text is a placeholder.
- Year-end donor tax statements, recurring monthly gifts, and import of historical GoFundMe data.
- Fundraising assistant chat and NARA research partnership pages.
