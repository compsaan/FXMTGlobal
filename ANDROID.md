# FXMT Global — Android app

The Android app is a [Capacitor](https://capacitorjs.com/) wrapper around the
existing FXMT platform. The platform files stay at the repository root and are
unchanged; `scripts/prepare-web.mjs` copies them into `www/` (gitignored) at
build time.

- App name: **FXMT Global**
- App ID: `com.compsaan.fxmtglobal`
- Version: 1.0.14 (versionCode 10014)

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

## In-app update notice

On open, the app fetches `app-version.json` from the `android-app` branch and,
if it is newer than the installed version, shows an in-app «يوجد تحديث جديد»
notice with a «تحميل التحديث» button (APK from the `android-latest` release).
**Every future release must bump `app-version.json`, `package.json`, and
`platform-version.json` to the same new version**, otherwise installed apps
will not see the update notice.

## Signing (fixed keystore)

All builds (debug and release) are signed with the fixed keystore in
`scripts/fxmt-signing.keystore.b64` (alias `fxmt`), applied by
`scripts/customize-android.py`. CI debug keystores are random per runner,
which made Android refuse updates over an installed app. This committed key
is only for consistent direct-APK updates; it is NOT Play Store release
security. A Play Store release still needs a secret release keystore.
Note: version bumps must also update the version fields in
`package-lock.json`, or `npm ci` fails in CI.

## Push notifications (FCM, since 2.2.0)

Firebase project `fxmt-global`; `scripts/google-services.json` (not a secret)
is copied into the generated app module and the google-services Gradle
plugin applied by `scripts/customize-android.py`. The app
(`@capacitor/push-notifications`, injected in `scripts/prepare-web.mjs`)
asks permission after login with an Arabic rationale, registers, and sends
the token to the Apps Script backend (`registerPushToken` /
`unregisterPushToken`) tied to the logged-in user. Channels: `prices`,
`transactions`, `sessions`, `general`. Sending happens server-side from
Apps Script via FCM HTTP v1; the service-account key lives only in Script
Properties, never in this repo.

<!-- push notifications release build -->
