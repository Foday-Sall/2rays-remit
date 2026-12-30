# 2Rays Remit

US-focused mobile money / remittance app built with **React Native + Expo**.
Send money to US contacts, US bank accounts, and US mobile wallets — plus
**wallet and bank payouts across The Gambia** (Wave, Afrimoney, QMoney, APS Wallet,
Yonna and Gambian banks, all with official logos) — with the Wave-style experience
(4-digit PIN, US phone registration, animated flows).

## Demo sign-in (v1.5.0)

Sign-in runs fully in **demo mode** — no backend, no third-party auth SDK,
nothing leaves the device:

- **Phone SMS** — enter your name + a `+1` US number → the 6-digit demo code
  (**246810**) is shown on the verification screen
- **Email** — enter any email address → the 6-digit demo code (**135790**) is
  shown on the verification screen
- **Google** — `Continue with Google` opens a mock "Choose an account" sheet
  (a demo account is derived from your name; no real Google account is used)

After verifying, new users set a 4-digit PIN (stored on-device only) and land
on Home; returning users unlock with their PIN. The auth method is kept in
local state for the profile record.

> Coinbase Embedded Wallets support was removed in v1.5.0 — the CDP SDK
> requires a new-architecture native build that conflicts with this repo's
> committed, size-optimized `android/` project, and it crashed the app on
> launch while adding ~5 MB of native crypto libraries.

### Demo money experience (intentional, no backend yet)

After sign-in the whole money experience stays in **local demo mode** — a
simulated `$1,250.00`-style balance (rate-driven), demo Top Ups that credit
the local balance, and Send Dalasi flows that write to Recent Activity and
produce the Transfer Receipt. **No Laravel/VPS API calls** are made.

## Money-sending options (v1.1.0)

- **US recipients** — contacts, favorites and new +1 numbers
- **Gambian mobile wallets** — Wave, Afrimoney, QMoney, APS Wallet and Yonna (official
  brand SVGs), with a recipient +220 number step and demo fallback
- **Gambian bank accounts** — Ecobank, Orabank, Access Bank, Megabank
- **Top up** — agent, bank transfer, debit card and mobile-money wallets
- All flows run on **demo data** (D 5,000 top-ups, D 1,000 withdrawals,
  seeded transaction feed with Wave/QMoney history)

## Stack

- Expo SDK 52 (Expo Router not used — classic `react-navigation` stack)
- React Native 0.76.9, React 18.3, Hermes engine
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

The release APK is kept lean via `android/app/build.gradle`:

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
git-ignored). **Do not run `npx expo prebuild`** — it would regenerate the
committed native project and drop the size optimizations.

## CI/CD (GitHub Actions)

| Workflow | File | What it does |
| --- | --- | --- |
| Security | `.github/workflows/security.yml` | Gitleaks full-history secret scan + `npm audit` (high/critical flagging) |
| CI | `.github/workflows/ci.yml` | `npm ci`, JSON validation, conditional tsc/eslint/jest, Metro bundle compile check |
| Build Android | `.github/workflows/build-android.yml` | `gradlew assembleRelease` (R8-minified, debug-signed) + APK upload as a workflow artifact |

Every push / PR to `main` produces a downloadable **release APK artifact**
in the run's *Artifacts* section — download, unzip, transfer to your phone,
install. The console log hides only the harmless Hermes sourcemap warnings
("variable was not declared") that every RN release build emits; the full
unfiltered log is uploaded alongside the APK.

## Security notes

- No `.env` files, keystores, or service credentials are committed (enforced
  by `.gitignore` and the Gitleaks pipeline).
- `npm audit` findings are flagged in the Security workflow log.
- CI builds are signed with the well-known debug keystore (safe for
  sideload/testing). For Play Store release: generate a dedicated keystore, add
  it as repository secrets, and wire the signing config.

## iOS (Expo SDK 56)

iOS is generated on demand and is **not** committed (`ios/` is git-ignored), so
no iOS build runs on GitHub. The app config is in `app.json` (`ios.bundleIdentifier`
`com.tworays.remit`) and `eas.json`.

- **Cloud build (no Mac needed):** `npx eas-cli build -p ios --profile preview`
  (needs an Expo account and an Apple Developer account).
- **On a Mac:** `npx expo prebuild --platform ios` then `npx expo run:ios`.

Always pass `--platform ios`. A plain `npx expo prebuild` would regenerate
`android/` and drop the size optimizations described above.

## Security notes (PIN)

The PIN is stored only as a salted SHA-256 digest in the device keychain
(`expo-secure-store`, see `src/lib/pinVault.js`), never in AsyncStorage. Older
installs migrate automatically on first launch. Unlock locks after every 5 wrong
tries (30s, 60s, 120s ... max 15 min).

## Folders

| Folder | What is in it |
|---|---|
| `src/` | The app's screens, shared by Android, iPhone and the web |
| `web/customer/` | What is different for customers in a browser |
| `web/admin/` | The admin dashboard's screens |
| `website/` | The landing page |
| `backend/` | The API and database |
| `android/`, `ios/` | Phone build files |

## Web app (`2raysremit.com/login`)

The same screens run in a browser with React Native Web. Files in `web/customer/` replace the phone-only parts
(payment sheet, Google and Apple sign-in, PIN check, pop-ups). On wide screens the app is a centred phone-size column.

- Run it: `npm run web`
- `npm run build` builds the landing page and the web app into `website/dist`.
- Set `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_STRIPE_KEY` (publishable only) and `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
  in the build. Without them the web app is a demo: no real sign-in, no payments.
- The API must allow the site: set `WEB_ORIGIN=https://2raysremit.com` on it.

