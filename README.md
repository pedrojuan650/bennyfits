# Card Perks preview (milestone 1)

A browser prototype with synthetic data. No dependencies, no install, no lockfile needed (Node built-ins only).

```sh
npm test                 # 12 engine checks (node:test), Node 20+
npm run build            # writes PREVIEW/dist/index.html, one self-contained page
open PREVIEW/dist/index.html
```

- `src/engine.js` pure calculation engine (dates, windows, cents, summaries, import validation). Port this to TypeScript first.
- `src/data.js` historical catalog (from the reference zip, pending issuer verification) and the synthetic demo wallet.
- `src/app.js`, `src/index.html` UI.

Runtime scope: one browser, localStorage persistence, no network, sync, notifications or sign-in.
Settings has a phone-width frame (360 / 430), dark mode, text size and a "preview as of" date for testing resets.

External assets: Google Fonts (Inter, Libre Caslon Text, both SIL Open Font License), loaded by URL and not bundled. Everything else is original code.
