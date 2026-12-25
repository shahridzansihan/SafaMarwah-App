# SafaMarwah Umrah Companion

One React application, built from the repository root, supplies both the website and the Android APK. There is no second `v2-react` application in this branch.

## Develop and verify

Use Node.js 22.12+ (Node 24 also works).

```sh
npm ci
npm run dev
npm run build
npm --prefix android-capacitor run prepare:web
npx playwright install --with-deps chromium
npm test
```

`npm run build` writes `dist/` and generates a versioned service worker caching the actual React bundles, app images and five Miqat photographs. Hash navigation works on static hosting and in the Android offline snapshot. Public Blogger articles and prayer APIs still require internet; cached prayer times are labelled with their date.

## Source

- `src/App.jsx`: React navigation, shared preferences and app shell.
- `src/pages/`: Umrah steps, prayers, checklist, FAQ, Miqat, religious reference topics, language and articles.
- `src/components/`: shared rendering, search, prayer times and banners.
- `src/data/content.json`: canonical Malay/English/Indonesian content and dictionaries. `prebuild` and `predev` generate smaller feature files in ignored `src/generated/`; edit the canonical file only.
- `src/data/presentation.json`: established static home/header/footer markup, rendered as React elements with explicit event handlers. The strings are content, not executable scripts.
- `src/styles/`: the established responsive design cascade plus small React additions.
- `public/`: shared images, PWA manifest and custom domain.

The active inventory matches the previous `main` menu: eight Umrah steps, eleven supplications, ten checklist items, eight FAQs, five Miqat locations, four religious reference topics, three languages, prayer times and Blogger articles. Removed digital-card, SOS, tawaf/saie-counter, notes, calendar, reminder, audio-player and backup modules are not reintroduced. Bookmarks on article cards remain available.

Existing local preference, checklist, prayer-cache and article-bookmark keys are preserved. No Supabase, login, agency-management or tracking integration is implied by this conversion.

## Website deployment

Publish the contents of `dist/`, never the source root. Before merging the migration, configure **Settings → Pages → Build and deployment → Source: GitHub Actions**. The `Deploy SafaMarwah React` workflow deploys only `main` to the existing domain `app.safamarwah.my`. A preview branch cannot run the production deploy job. Keep the previous commit/tag as rollback history rather than maintaining a second editable app.

## Android

See `android-capacitor/README.md`. The wrapper tries the live domain first and falls back after the origin-checked handshake fails. Its `offline.html`, JS and CSS come from the exact same `dist/` as the website. Rebuild/reinstall to update the bundled offline version. Debug APK build success does not replace testing the hybrid frame and native layout on an Android device.

## Migration reference

Source baseline: commit `6999092c9b17ec28ab03c26aeae12a1bea961ba0` (25 October 2026). `qa/content-parity.mjs` verifies original content directly against that Git commit; `qa/react-app.spec.cjs` tests the published menu and its interactions, responsive bounds, storage, sanitized article rendering, production offline cache and identical Android/web bundles.

## Performance, offline status and search

Guide, prayer, reference and search code loads when opened. The homepage does not request these feature bundles; the service worker saves them in the background so they remain available offline. The initial JavaScript budget is 350 KB (108 KB gzip), compared with 369,471 bytes before these improvements. Eleven exactly repeated CSS rules were removed without reordering the remaining cascade.

The offline panel confirms readiness through the service worker only after every required file is present and the worker matches the current build identity. Missing or outdated storage is labelled accurately; Save offline guides can repair an incomplete cache while connected. Native offline snapshots show that guides are bundled. New articles, map links, article translations and current prayer times still require internet.

Search groups results into guides, prayers, FAQ, references and articles, with per-category counts and filters. It indexes content once per language/feed update, matches multiple words regardless of order, normalizes Arabic vocalization and Latin accents, and opens the selected prayer or FAQ directly. Existing religious content remains unchanged.

## Personal reading and preparation

Arabic prayer text has an independent 80–200% size control on the prayer and step pages, with reset and saved preference (`sm-arabic-font`). General text size remains separate. The guide overview offers Resume last reading after a valid step is opened (`sm-last-guide-step`); this records reading only, not religious completion.

The checklist preserves the ten original items and their `sm-phase-checks` state. Users can add, check and delete up to 100 personal items of 120 characters each (`sm-personal-checklist`); progress includes both lists. User text renders as plain text. These preferences and items belong to the current device/browser storage, are available offline, and do not sync between devices. Storage failures are shown rather than claiming a successful save.

## Button appearance

`src/styles/buttons.css` provides shared 48px minimum control height, 12px corners, 8px gaps, primary/outlined variants, square icon targets and consistent focus/disabled states. It is loaded after the retained legacy presentation rules. Tabs share equal columns and grow together when translated labels wrap; reading/navigation cards keep their content layout. Arabic-size reset uses an icon with a localized accessible name.
