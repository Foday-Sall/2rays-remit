# 2Rays Remit

People in the USA pay by card (Stripe). Family in The Gambia receives dalasi in a wallet or bank (Waychit).

Lessons learned and traps: @AGENTS.md

## Rules

- **One job per file.** When something breaks, its file name should say where to look.
- **Every code file stays under 200 lines.** A test checks this. Split by job, not by line count.
- **Few comments,** short and simple, only where the code cannot say why. No dashes in place of commas.
- **Plain SQL.** Values always go in as `$1`, `$2`, never glued into the text.
- **Each person reaches only their own data.** The user id comes from the sign-in (`res.locals.userId`), never from the request. Every query on customer data filters by it. Someone else's record answers 404. Add new customer routes to `backend/test/routes/ownData.test.ts`.
- **Dashboard design** follows `web/admin/DESIGN.md`. Read it before changing a dashboard page.
- **Admin pages** live under `/admin/api`, behind `requireAdmin`. Every change an admin makes calls `audit`.
- **A transfer never changes after it is made:** not its amounts, its owner or where it goes. The database refuses it. The ledger (`ledger_entries`) is written by a trigger, never by code.
- **Anything about money needs a test,** including one that shows it cannot pay or refund twice.
- **Nothing is hardcoded** that the owner may want to change: rates, fees and limits come from the database.
- **Never** put keys or secrets in the code, the logs or a commit.

## Ask first

Building the APK, changing the version number, pushing to `main`, updating the live server, or changing how the app looks.

Commits use the owner's name only: no AI names in commits or branch names.

## Where things are

| Folder | Job |
|---|---|
| `src/screens`, `src/components` | The app, on phone and web. Grouped by area: `auth`, `pin`, `send`, `home`, `account` |
| `src/services` | What the app asks the server and the phone: `account`, `signin`, `pin`, `send`, `server` |
| `src/store` | What the app remembers |
| `src/hooks`, `src/utils`, `src/platform` | Screen sizing and other small helpers |
| `src/icons` | Every drawing: `ui`, `wallets`, `banks`, `flags`, `brand`, `payments`, `people` |
| `web/customer` | Files that replace the ones in `src` for the web app, at the same path |
| `web/customer/wide` | The web app on tablets and laptops. Phones keep the screens in `src` |
| `web/admin/src/pages` | The dashboard (React, TypeScript and shadcn/ui), one folder per page |
| `web/admin/src/components` | Dashboard parts the pages share. `ui` holds the shadcn/ui components |
| `web/admin/src/lib`, `src/hooks` | What the dashboard asks the server, and small helpers |
| `website` | Landing page. React, TypeScript and shadcn/ui, one file per part in `website/src/sections`. `website/worker.js` passes `/login` and `/app` to the server |
| `web/deploy` | Puts the web app on the server, and holds the web and dashboard addresses |
| `backend/src/routes` | One file per group of addresses, dashboard pages in `routes/dashboard` |
| `backend/src/services` | The rules: `payouts`, `payments`, `messages`, `telegram`, `security`, `system` |
| `backend/src/repositories` | Database queries that are shared or long |
| `backend/src/clients` | Stripe, Waychit, email and texts |
| `backend/migrations` | Table changes. Add a new file, never edit an old one |

Names: components and screens are `PascalCase.js`, everything else in the app `camelCase`. One job per file, named after the job.

## Check before finishing

```bash
npm test                      # the app
cd backend && npm run typecheck
TEST_DATABASE_URL=postgres://... npm test   # a scratch database only, never the real one
```
