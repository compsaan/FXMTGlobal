# FXMT Global — Android app

The Android app is a [Capacitor](https://capacitorjs.com/) wrapper around the
existing FXMT platform. The platform files stay at the repository root and are
unchanged; `scripts/prepare-web.mjs` copies them into `www/` (gitignored) at
build time.

- App name: **FXMT Global**
- App ID: `com.compsaan.fxmtglobal`
- Version: 1.0.12 (versionCode 10012)

## Build a debug APK (for testing)

GitHub Actions: run the **Build Android debug APK** workflow
(`.github/workflows/android-debug-apk.yml`) manually, or push to the
`android-app` branch. The APK is uploaded as the `fxmt-global-debug-apk`
artifact.

Locally (requires JDK 21 and the Android SDK):

```bash
npm ci
npm run android:debug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

## Release / Play Store

The debug APK is signed with the debug key and is only for testing. A Play
Store release needs a release signing keystore (kept secret, never committed)
and an Android App Bundle (`./gradlew bundleRelease`).

Note: the generated `android/` directory is gitignored and regenerated in CI
(`npm run android:init`, which runs Capacitor's generator plus
`scripts/customize-android.py` for icons/splash/version). Run the same command
locally before opening the project in Android Studio.
