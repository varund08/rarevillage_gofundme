# Rare Village Giving

Rare Village's own donation and fiscal-sponsorship platform, replacing GoFundMe Pro.

- **Donors** find a family, give through Stripe Checkout, and get a receipt by email. They can message a fund from its page and look up past receipts at `/receipts`.
- **Families** apply online (this replaces the signed PDF), build their page from a template, and send in invoices and reimbursements. They can see their live balance, every gift and every payment at any hour. They read donor messages in their inbox and get help from a **fundraising coach** (Claude) that knows their fund.
- **Rare Village staff** review applications, approve and pay invoices, record checks and wires, and export everything to CSV. They also handle messages for funds without a family account, resend receipts, and see every email in the outbox.

**Demo video (1.5 min):** [docs/demo.mp4](docs/demo.mp4). It shows a donor giving, a family sending in an invoice, staff paying it, and the family seeing the payment.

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

`db:seed` also imports Rare Village's 59 real funds from `prisma/data/` (pulled from rarevillage.org/our-village and the GoFundMe Pro campaign pages on Dec 1, 2026). It brings in each fund's name, goal, logo or photo, and story where one was public. Personal phone numbers and emails were removed from the stories. Two things are not exact yet:
- **"Raised so far" is approximate.** It's the goal times the percentage shown on rarevillage.org. Before launch, replace it with exact totals from a GoFundMe Pro export.
- **33 older campaigns had no public story.** Those pages show a short note until the family adds one.

To load only the real funds into an existing database, run `npx tsx prisma/import-rarevillage.ts`. It's safe to re-run.

The three sample families (Lily, Owen, June) are fictional and unpublished. They only exist so the family portal and staff admin have activity to show.

Sample logins (password `village-demo-2026`): `staff@example.org` (admin), `family@example.org` (family with two funds), `applicant@example.org` (has an application waiting for review).

If `STRIPE_SECRET_KEY` is empty and `DEMO_PAYMENTS=true`, the donate button records a fake gift so you can click through the flow. Demo payments are switched off in production builds.

## Deploy to Vercel

1. Create a Postgres database (Neon, Supabase or Vercel Postgres). Set `DATABASE_URL` (pooled) and `DIRECT_URL` (direct).
2. Set `APP_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `STRIPE_FEE_PERCENT` in Vercel. Use `sk_test_…` keys until launch.
3. For email, create a [Resend](https://resend.com) account, verify the sending domain (for example rarevillage.org), and set `RESEND_API_KEY` and `EMAIL_FROM`. Until then, emails are recorded in Admin → Email outbox instead of sent.
4. For the fundraising coach, set `ANTHROPIC_API_KEY`. The coach uses Claude Opus 5.5 and allows each family member 40 messages a day (`COACH_DAILY_LIMIT` in `src/lib/coach.ts`).
5. In Stripe, add a webhook endpoint `https://<APP_URL>/api/stripe/webhook` for these events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`.
6. Vercel runs `vercel-build`, which applies migrations and then builds.
7. Create the first staff account by running `npm run create-admin -- you@rarevillage.org "Your Name"` against the production `DATABASE_URL`.
8. Load Rare Village's 59 funds into the production database: `DATABASE_URL=... npx tsx prisma/import-rarevillage.ts`.
9. Point a subdomain such as `giving.rarevillage.org` at Vercel in GoDaddy. Then link the Donate button on the WordPress site to it.

### Demo deployment (before Stripe is connected)

To give Kasey a clickable demo, use a separate demo database, never the real one, and set these extra variables:
- `DEMO_PAYMENTS=true` and `ALLOW_DEMO_IN_PROD=true`, so the donate button records a test gift without charging a card.
- Leave `STRIPE_SECRET_KEY` empty.

Then run `ALLOW_SEED=true npm run db:seed` against the demo database. This loads the 59 funds plus the demo logins (`staff@example.org`, `family@example.org`, password `village-demo-2026`).

Remove all of this before real launch: delete the demo variables, use a fresh database, and create real staff accounts with `npm run create-admin`.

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
- The contact form and receipt lookup have a honeypot field and rate limits. The receipt lookup gives the same answer whether or not an email has gifts, so it can't be used to check who donated. Donor emails reach families only as the reply-to address on the notification.
- The coach endpoint checks fund access, the request's Origin, and a daily message limit. Its error notes are never saved into the conversation sent to Claude.
- An audit log records sign-ins, approvals, payments, ledger entries and page edits.
- Server actions get Next.js's built-in Origin check against CSRF.

## Before launch (not in this MVP)

- More email: alerts to families when an invoice is paid, and password reset. Receipts and fund messages are already done.
- Two-factor authentication for staff accounts.
- Move file storage from Postgres to a private S3 or R2 bucket once volume grows.
- Replace the placeholder fiscal sponsorship agreement text with Rare Village's real agreement.
- Replace the approximate "raised so far" figures with exact GoFundMe Pro totals, and collect stories and photos for funds that don't have them.
- Year-end donor tax statements, recurring monthly gifts, and import of historical GoFundMe data.
- NARA research partnership pages.
