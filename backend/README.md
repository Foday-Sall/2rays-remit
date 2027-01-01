# 2Rays Remit backend

Node.js 22 + TypeScript, Express 5, PostgreSQL, [Better Auth](https://better-auth.com) for sign-in. Takes the
customer's payment with Stripe (cards only, also in Apple Pay and Google Pay), then pays the person in The Gambia
through Waychit. Runs `.ts` files directly (Node 22.18+), no build step.

## How a transfer moves

1. `GET /pricing`: the app shows the current rate, fee and limits (public).
2. `POST /transfers`: signed-in people only. The server prices the transfer itself and saves it as `CREATED`.
3. `POST /transfers/:id/payment-intent`: called from Stripe's payment form; returns the client secret.
4. `POST /webhooks/stripe`: signed by Stripe. Only this marks the transfer `PAID`, then the payout is sent.
5. `POST /webhooks/waychit`: not signed, so the status is read back from Waychit before it is used.
   `DELIVERED` when paid out, `REFUNDED` (card refunded) if the payout fails.
6. `GET /transfers/:id`: the app follows the status. You only ever see your own transfers.

A job every 2 minutes retries payouts left `PAID` (empty balance, provider down) and checks unfinished ones again.
Several server copies are safe: a database lock lets only one run the job.

Real money is sent only for payments that Stripe marks as live. A payment made with a test card waits, also after the switch to a live key.

## Sign-in (Better Auth, under `/api/auth/*`)

- Google and Apple, on only when their keys are set (see `.env.example`). For Apple on Android, add `<BETTER_AUTH_URL>/api/auth/callback/apple` as a return URL on the Services ID.
- Email sign-in with a 6-digit code is closed to the outside (`SIGN_IN_CALLS` in `src/app.ts`), as no app uses it.
- Phone check with Twilio Verify: also closed. Setting `TWILIO_VERIFY_SERVICE_SID` would block transfers, as nobody can verify.
- Only the calls our apps make are open. The list is `SIGN_IN_CALLS` in `src/app.ts`; add a path there when the app needs a new one.
- Rate limits for sign-in are stored in the database. Run behind Caddy so `X-Forwarded-For` is set, and keep the port closed to the internet.

## Dashboard (`/admin`)

The files are in `web/admin/`. Build them with `npm ci && npm run build` there (on the server: `sudo bash web/deploy/admin.sh`). Only Google accounts listed in `ADMIN_EMAILS` get in, and its API answers only pages
from its own address. Rates, fees, limits, customers, ID checks, payments and hand-made payouts are all there.

## Folders (each file does one job)

```
src/
  server.ts            starts everything on a server
  worker.ts            the same app on Cloudflare Workers
  wire.ts              puts the pieces together, shared by both
  app.ts               builds the Express app: sign-in first, then webhooks, then JSON routes
  deps.ts              the pieces the routes need, passed in so tests can swap them
  config/env.ts        reads environment variables
  db/                  pool.ts (connection), migrate.ts (runs migrations/*.sql). The API does not run them itself.
  auth/                Better Auth setup, and cookie to user
  middleware/          sign-in, admin, device, origin and rate checks, error answers
  routes/              one file per part of the API
  services/            price math, recipient checks, payouts and refunds, disputes, emails, the retry job
  repositories/        the SQL
  clients/             stripe, waychit, twilio, cloudflareMail (one outside service per file)
```

## Run

```
docker run -d --name tworays-db -e POSTGRES_USER=tworays -e POSTGRES_PASSWORD=<pick-one> -e POSTGRES_DB=tworays -p 5432:5432 postgres:17
npm ci
npx auth@1.7.31 migrate --config src/auth/auth.ts -y   # Better Auth's tables (again after turning on a plugin)
npm run migrate                                        # our tables, after Better Auth's
npm start
npm test    # set TEST_DATABASE_URL to an empty test database
```

Secrets go only in the server's environment, never in this repo or the app.

## Running on Cloudflare Workers

The same app also runs as the Worker `2rays-api` (`src/worker.ts`, `wrangler.jsonc`). Nothing is deployed until you do it.

1. Create the Postgres database, then run both table setups against it: `npx auth@1.7.31 migrate --config src/auth/auth.ts`, then `npm run migrate`. Make the API its own login with `deploy/app-role.sql`, and use that login in step 2.
2. `npx wrangler hyperdrive create 2rays-db --connection-string="..." --caching-disabled`, and put the id in `wrangler.jsonc`.
3. `npx wrangler secret put NAME` for: `BETTER_AUTH_SECRET` and `KYC_KEY` (the **same** values as your server, or sessions, PINs and ID photos stop working), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `WAYCHIT_API_KEY`, `ADMIN_EMAILS`, and whichever of `GOOGLE_*`, `APPLE_*`, `TWILIO_*`, `TELEGRAM_*`, `TURNSTILE_SECRET_KEY` you use.
4. `npm run deploy:worker`, and test on the workers.dev address with Stripe test keys.
5. Move your data, stop the old server so only one retries payouts, then point `api.2raysremit.com` at the Worker.

Differences from the server: the retry job is a Cron Trigger, the per-user limit is Cloudflare's (counted per
location), tables are not set up at startup, and the built `web/admin/dist/` is hosted on its own.
