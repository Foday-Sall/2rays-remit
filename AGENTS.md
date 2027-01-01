# Notes for AI agents

Read `CLAUDE.md` first: it has the rules and the folder map. This file holds what we learned the hard way. Keep it short.

## How to work

- The owner writes short, informal messages. Answer in plain, simple words.
- Fixing a security problem: write a test that performs the attack, see it work on the old code, then fix it.
- Finished fixes are committed under the owner's name (no AI names) and pushed to `main`.
- A push to `main` publishes the landing page by itself. The server, web app and dashboard update separately, and only when the owner says yes.
- This repository is public. Never write keys, server details, personal emails or unfixed weaknesses into it.

## Must stay true

- Customers never see the names of the companies we are built on. Say "card payment company" or "payout partner".
- A notice from outside is only a hint. Ask the card or payout company again with our own key, and check the money matches the transfer.
- Never refund a payout without asking the payout partner whether it already went out.
- A test card payment never sends real money.
- Never start a new payment until the last one is known to be unpaid.
- Before an admin pays by hand, the transfer is marked so nothing else sends or refunds it.
- Limits count from `paid_at`, and an unpaid payment is closed when its price stops being held.
- The server refuses a new transfer unless this sign-in gave the PIN in the last 15 minutes. Tests use `givePin`.
- Google refuses sign-in inside other apps' built-in browsers, so the web app asks to open a real one.
- Uploads: check the size, that it is a real photo and its pixel size. Limit uploads per person and in total before reading the body.
- Every action that costs money or sends a message has a limit per person and a total one.
- Closing an account must not reset fraud counts, limits or blocks.
- Reset codes wait longer each time (`repositories/codeWait.ts`). The app shows a countdown, not an error.
- Only Google and Apple sign-in are open. Before opening email or phone codes, limit tries per address and ask for a fresh sign-in.
- A browser sign-in never returns to an app link.
- Locking an account to a phone needs a fresh sign-in.
- A locked account lets only trusted phones act, including signing other phones out.
- Lists are paged, lookups are indexed, and no loop runs a query or a search inside a loop when one query or a `Map` does it.

## Traps

- SQL that uses one value twice with different types needs a cast, such as `$1::text`.
- Some tests build their own small `"user"` and `"session"` tables. New code that reads those tables needs them added there.
- `connect ECONNREFUSED` in tests means Postgres is not running: `service postgresql start`.
- Building the web app locally, use `npx expo export --clear`, or an old API address stays cached.
- Express routes ignore letter case and a trailing slash. A guard must cover them too.
- The app's sign-in library calls do not send the device headers. Do device-gated work in our own routes.
- A new customer route goes into `backend/test/routes/ownData.test.ts`.
- A new table change is a new file in `backend/migrations`.
