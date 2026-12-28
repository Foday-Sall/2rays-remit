# 2Rays Remit backend

Node.js 22 + TypeScript, Express 5, PostgreSQL, [Better Auth](https://better-auth.com) for sign-in. Takes the
customer's payment with Stripe (cards only, including cards in Apple Pay and Google Pay), then pays the recipient in The Gambia through a payout provider (Waychit for now).
Runs `.ts` files directly (Node 22.18+), no build step.

## How a transfer moves

1. `GET /pricing` - the app shows the current rate, fee settings and limits (public).
2. `POST /transfers` - signed-in users only. The server prices the transfer itself and saves it as `CREATED`.
3. `POST /transfers/:id/payment-intent` - called from Stripe's payment sheet; returns the client secret.
4. `POST /webhooks/stripe` - signed by Stripe. Only this marks the transfer `PAID`, then the payout is sent.
5. `POST /webhooks/waychit` - not signed, so the status is read back from Waychit before it is used.
   `DELIVERED` when paid out; `REFUNDED` (card refunded) if the payout fails.
6. `POST /admin/transfers/:id/send` - header `x-admin-key`; sends a transfer stuck in `PAID`. Off unless `ADMIN_API_KEY` is set.
7. `GET /transfers/:id` - the app's sending screen follows the status. You only ever see your own transfers.

A job every 2 minutes retries payouts left `PAID` (empty balance, provider down) and re-checks pending ones.
Several server copies are safe: a database lock lets only one run the job.

## Sign-in (Better Auth, under `/api/auth/*`)

- Google and Apple, on only when their keys are set (see `.env.example`). For Apple on Android, add `<BETTER_AUTH_URL>/api/auth/callback/apple` as a return URL on the Services ID.
- Email sign-in with a 6-digit code (no passwords), on when `RESEND_API_KEY` is set. New emails sign up automatically.
- Phone check with Twilio Verify, on when `TWILIO_VERIFY_SERVICE_SID` is set. Then a transfer needs a verified phone.
  Code sends are limited to 3 a minute.
- The app uses `@better-auth/expo` and sends the session cookie with each call to this API.
- Rate limits are stored in the database. Run behind Caddy so `X-Forwarded-For` is set, and keep the port closed to the internet.

## Folders (each file does one job)

```
src/
  server.ts            starts everything (the only place that reads secrets and listens)
  app.ts               builds the Express app: Better Auth first, then webhooks, then JSON routes
  deps.ts              the pieces the routes need, passed in so tests can swap them
  errors.ts            BadRequest (a 400 with a plain sentence)
  config/env.ts        reads environment variables
  db/                  pool.ts (connection), migrate.ts (runs migrations/*.sql)
  auth/                auth.ts (Better Auth setup), getUser.ts (cookie to user)
  middleware/          requireSignIn, requireAdminKey, errorHandler
  routes/              health, pricing (+quote), transfers, webhooks, admin
  services/            quote (price math), recipient (checks), payout (pay and refund), retryJob
  repositories/        pricing, transfers (all the SQL for them lives here)
  clients/             stripe, waychit, twilio, resend (one outside service per file)
```

## Run

```
docker run -d --name tworays-db -e POSTGRES_USER=tworays -e POSTGRES_PASSWORD=<pick-one> -e POSTGRES_DB=tworays -p 5432:5432 postgres:17
npm install
npm run migrate                                   # transfers and pricing tables
npx auth@latest migrate --config src/auth/auth.ts -y   # Better Auth tables (re-run after turning on a plugin)
npm start
npm test    # set TEST_DATABASE_URL to an empty test database
```

Secrets go only in the server's environment, never in this repo or the app.

## Not built yet

- The app is not wired to this API yet (it still runs the demo flow) and Better Auth must be set up in it (its link scheme is `com.tworays.remit`).
- Own KYC (ID photos, review, sanctions check, limits by level) and a sign-in log table.
- The client's controls for rate, fee and limits (Telegram bot), with change history and a break-even guard.
- Low-balance alerts for the payout account.

## Running on Cloudflare Workers

The same app also runs as the Worker `2rays-api` (`src/worker.ts`, `wrangler.jsonc`). Nothing is deployed until you do it.

1. Create the Postgres database, then run both table setups against it: `npm run migrate`, and `npx auth@1.7.31 migrate --config src/auth/auth.ts`.
2. `npx wrangler hyperdrive create 2rays-db --connection-string="..." --caching-disabled`, and put the id in `wrangler.jsonc`.
3. `npx wrangler secret put NAME` for: `BETTER_AUTH_SECRET` (the **same** value as your server, or sessions and PINs stop working), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `WAYCHIT_API_KEY`, and whichever of `GOOGLE_*`, `APPLE_*`, `TWILIO_*`, `TELEGRAM_*`, `ADMIN_API_KEY` you use. Email sign-in turns on once `TURNSTILE_SECRET_KEY` is set.
4. `npm run deploy:worker`, and test on the workers.dev address with Stripe test keys.
5. Move your data, stop the old server so only one retries payouts, then point `api.2raysremit.com` at the Worker.

Differences from the server: the retry job is a Cron Trigger, the per-user limit is Cloudflare's (counted per location), and tables are not set up at startup.

