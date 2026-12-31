# Customer web app

The web version of 2Rays. It is the same app as Android and iPhone (the screens are in `src/`);
this folder holds only what is different in a browser.

A file here replaces the file with the same path in `src/` when building for the web:
`web/customer/services/server/api.js` is used instead of `src/services/server/api.js`. `metro.config.js` does this.

- `platform/` screen sizes (`bySize.js` picks phone or wide), side menu, addresses, keyboard
- `wide/` the layouts for tablets and laptops. They use the same `use...` files as the phone screens, so paying and signing in work the same
- `services/` sign-in, payments, contacts and storage, the browser way
- `routes.mjs` gives every screen address its own page

Build it with `npx expo export --platform web --output-dir website/dist/login && node web/customer/routes.mjs`.
The landing page is separate, in `website/`.
