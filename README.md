# 2Rays Remit

US-focused mobile money / remittance app built with **React Native + Expo**.
Send money to US contacts, US bank accounts, and US mobile wallets — plus
**wallet and bank payouts across The Gambia** (Wave, QMoney, Nafa, Afrimoney
and Gambian banks, all with official logos) — with the Wave-style experience
(4-digit PIN, US phone registration, animated flows).

## Real authentication — Coinbase Embedded Wallets (v1.3.0)

Sign-in is powered by **Coinbase Embedded Wallets** (`@coinbase/cdp-core` +
`@coinbase/cdp-hooks`) with three real methods:

- **Phone SMS OTP** — enter a `+1` US number → `signInWithSms` → real 6-digit
  SMS from Coinbase → `verifySmsOTP`
- **Email OTP** — enter an email → `signInWithEmail` → real 6-digit email
  code → `verifyEmailOTP`
- **Google Sign-In** — `Continue with Google` → `signInWithOAuth('google')`
  → completes in the browser and redirects back into the app via the
  `tworays-remit://oauth-callback` deep link

Every authenticated user automatically gets an EVM **smart account**
(`ethereum.createOnLogin: 'smart'`).

### Enabling real auth (one value needed)

The SDK initializes from `EXPO_PUBLIC_CDP_PROJECT_ID`:

1. Copy your Project ID from <https://portal.cdp.coinbase.com/projects/overview>.
2. In the CDP portal, **Embedded Wallets Configuration** → add the origin/
   redirect `tworays-remit://oauth-callback` (and allow the Google provider).
3. Provide the value in **either** place:
   - Local: `cp .env.example .env` and set `EXPO_PUBLIC_CDP_PROJECT_ID=...`
   - CI (APK builds): add the repository secret
     `EXPO_PUBLIC_CDP_PROJECT_ID` (*Settings → Secrets and variables →
     Actions*), it is injected into the gradle bundle step automatically.

Until a Project ID is set, sign-in falls back to a **local demo code**
(246810) so the APK always works end to end.

### Demo mode (intentional, no backend yet)

After sign-in the whole money experience stays in **local demo mode** — a
simulated `$1,250.00`-style balance (rate-driven), demo Top Ups that credit
the local balance, and Send Dalasi flows that write to Recent Activity and
produce the Transfer Receipt. **No Laravel/VPS API calls** are made.

## Money-sending options (v1.1.0)

- **US recipients** — contacts, favorites and new +1 numbers
- **Gambian mobile wallets** — Wave, QMoney, Nafa and Afrimoney (official
  brand SVGs), with a recipient +220 number step and demo fallback
- **Gambian bank accounts** — Ecobank, Orabank, Access Bank, Megabank
- **Top up** — agent, bank transfer, debit card and mobile-money wallets
- All flows run on **demo data** (D 5,000 top-ups, D 1,000 withdrawals,
  seeded transaction feed with Wave/QMoney/Nafa history)

## Stack

- Expo SDK 52 (Expo Router not used — classic `react-navigation` stack)
- React Native 0.76.5, React 18.3, Hermes engine
- Lottie animations, React Native SVG icon set, GT Walsheim brand fonts

## Repository layout

```
App.js, index.js      App entry & registration
src/                  Screens, components, store, theme, helpers
assets/               Brand images, fonts, Lottie JSON, SVG icon modules
android/              Native Android project (committed source)
.github/workflows/    Security / CI / Android APK pipelines
```

All assets are committed as real files (PNG / TTF / JSON / JS) — no encoded
blobs, no bootstrap scripts. `android/` is committed on purpose (bare workflow)
so CI builds exactly what's described here, with the size optimizations below.

## APK size optimizations

The release APK is kept under 25 MB via `android/app/build.gradle`:

- `minifyEnabled true` + `shrinkResources true` — R8 code & resource shrinking
- `resConfigs 'en'` — English-only resources (drops other locales from AndroidX)
- `ndk.abiFilters 'arm64-v8a', 'armeabi-v7a'` — real-device ABIs only (no emulator ABIs)
- `expo.useLegacyPackaging=true` — deflate-compressed native libs (smaller download)
- PNG crunching enabled

## Local development

```bash
npm ci                  # install dependencies
npx expo start          # dev server
cd android && ./gradlew assembleRelease   # release APK
```

The `android/` directory is the source of truth for native builds; it is
committed (build outputs, `local.properties`, and release keystores are
git-ignored).

## CI/CD (GitHub Actions)

| Workflow | File | What it does |
| --- | --- | --- |
| Security | `.github/workflows/security.yml` | Gitleaks full-history secret scan + `npm audit` (high/critical flagging) |
| CI | `.github/workflows/ci.yml` | `npm ci`, JSON validation, conditional tsc/eslint/jest, Metro bundle compile check |
| Build Android | `.github/workflows/build-android.yml` | `gradlew assembleRelease` (R8-minified, debug-signed) + APK upload as a workflow artifact |

Every push / PR to `main` produces a downloadable **release APK artifact**
(under 25 MB) in the run's *Artifacts* section — download, unzip, transfer to
your phone, install.

## Security notes

- No `.env` files, keystores, or service credentials are committed (enforced
  by `.gitignore` and the Gitleaks pipeline).
- `npm audit` findings are flagged in the Security workflow log.
- CI builds are signed with the well-known debug keystore (safe for
  sideload/testing). For Play Store release: generate a dedicated keystore, add
  it as repository secrets, and wire the signing config.
