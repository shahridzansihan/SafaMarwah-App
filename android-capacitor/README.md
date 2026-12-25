# SafaMarwah Android

The Android wrapper and website use one React app in the repository root.

## Build a test APK

Use GitHub Actions → SafaMarwah Android APK → Run workflow on the desired branch. The workflow builds the root React project first, copies its `dist/` into the Android wrapper, then creates the debug APK artifact. It is a test build, not a signed Play Store release.

For a local build, use Node.js 22.12+, Java 21 and the Android SDK:

```sh
# Repository root
npm ci
npm run build
cd android-capacitor
npm ci
npm run android:init
cd android
./gradlew assembleDebug
```

For an already-generated Android project, run the root build again, then `npm run android:sync` in this directory.

## One source for online and offline

`prepare-web.mjs` refuses to run without a compiled React `dist/index.html`. It copies the complete production build, retains its entry as `offline.html`, then installs the small online-first `hybrid-shell.html` as the native entry.

The shell embeds `https://app.safamarwah.my/` and requires an origin-checked reply. If offline or no reply arrives within ten seconds, it uses the bundled React snapshot. The snapshot and website use identical hashed JS/CSS files. Updates to the live website can appear online without APK replacement; updating the bundled snapshot requires rebuilding and reinstalling the APK.

The live host must allow framing in Android WebView. A restrictive `frame-ancestors` policy or `X-Frame-Options` can prevent online rendering. Test the online handshake, fallback, status bar, splash poster, navigation and reconnect on a physical Android device before release. API-based content still needs internet. Debug signing identities may differ between builds.
