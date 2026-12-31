# 2Rays Remit

Send dollars from the USA; family in The Gambia receives dalasi in Wave, Afrimoney, QMoney, APS Wallet, Yonna or a
bank account. One app for Android, iPhone and the web, built with React Native and Expo.

Everything the app shows comes from our server: the rate, the fee, the limits, your transfers. Nothing is made up in
the app, and without a connection it says so.

## Folders

| Folder | What is in it |
|---|---|
| `src/` | The app's screens, shared by Android, iPhone and the web |
| `web/customer/` | What is different for customers in a browser |
| `web/admin/` | The admin dashboard, in React and shadcn/ui |
| `website/` | The landing page |
| `backend/` | The API and database, with its own [guide](backend/README.md) |
| `android/`, `ios/` | Phone build files |

## How a customer uses it

1. Sign in with Google or Apple, give a legal name and birth date, choose a 4-digit PIN.
2. Pick a Gambian number (83 or 87) or a bank account, and an amount. The server sets the price.
3. The first time, send a photo of an ID. An admin approves it in the dashboard.
4. Pay by card. The card number goes straight to Stripe, never to us.
5. Waychit pays the wallet or bank, and the app follows it until it has arrived.

## Run it

```bash
npm ci
npx expo start                              # phones
npm run web                                 # browser
npm test
cd android && ./gradlew assembleRelease     # release APK
```

Settings go in the environment when building. None of them is a secret, because they end up inside the app:

| Name | What it is |
|---|---|
| `EXPO_PUBLIC_API_URL` | The API's address. Without it: `https://api.2raysremit.com` |
| `EXPO_PUBLIC_STRIPE_KEY` | Stripe's publishable key (`pk_...`), never the secret one |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | The Google web client's id |

`android/` is edited by hand to keep the APK small. **Do not run `npx expo prebuild` without `--platform ios`**, or it
is made again without those settings.

## Web app and landing page

```bash
npm run build                                                    # landing page, into website/dist
npx expo export --platform web --output-dir website/dist/login   # web app
node web/customer/routes.mjs                                     # a page for every address, with its safety rules
```

Files in `web/customer/` replace the phone-only files in `src/` with the same path. The API must allow the site: set
`WEB_ORIGIN=https://2raysremit.com` on it.

## GitHub jobs

| Job | When | What it does |
|---|---|---|
| Security | every push to `main` | looks for secrets in the whole history, and for known holes in libraries |
| CI | every push to `main` | app tests, and checks that the app bundles |
| Backend | when `backend/` changes | type check and API tests with a real database |
| Build Android APK | only when asked | builds the APK and sends it to Telegram |
| Device tests | only when asked | opens the app on many screen sizes, Android and iPhone |
| Build unsigned iOS IPA | only when asked | an iPhone build to install with Sideloadly |

## Security

- No `.env` files, keystores or keys in the repo; the Security job checks.
- On a phone the PIN is kept only as a salted hash in the phone's secure storage. In a browser nothing is kept and the
  server checks it. Every 5 wrong tries it pauses, longer each time.
- Test APKs are signed with the public debug key. Before the Play Store, make your own signing key and keep it safe.
