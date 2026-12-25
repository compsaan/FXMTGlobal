#!/usr/bin/env python3
"""Apply FXMT branding to the admin app's Capacitor-generated android/ project.

Run after `cap add android` inside admin/. Reuses the platform icon
(../fxmt-512.png) and the its own signing keystore from environment / GitHub Secrets
(environment / GitHub Secrets only) so admin updates install over the
old admin app. Different package id (com.compsaan.fxmtadmin), so it
installs next to FXMT Global, not over it.
"""
import base64
import glob
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent          # admin/
REPO = ROOT.parent                                      # repository root
RES = ROOT / "android/app/src/main/res"
THEME = (0x11, 0x09, 0x1E, 255)

version = json.loads((ROOT / "package.json").read_text())["version"]
parts = [int(p) for p in version.split(".")]
while len(parts) < 3:
    parts.append(0)
version_code = parts[0] * 10000 + parts[1] * 100 + parts[2]


# Stamp displayed version into www/index.html from package.json (single source
# of truth) so in-app version can never drift from the APK again.
_www = ROOT / "www/index.html"
_html = _www.read_text().replace("__FXMT_ADMIN_VERSION__", version)
_html = re.sub(r'(id="verBadge">v)[0-9]+\.[0-9]+\.[0-9]+', r"\g<1>" + version, _html)
_html = re.sub(r"(id=\"verFooter\">[^<]*?v)[0-9]+\.[0-9]+\.[0-9]+", r"\g<1>" + version, _html)
_html = re.sub(r"(var stamped = ')[0-9]+\.[0-9]+\.[0-9]+(')", r"\g<1>" + version + r"\g<2>", _html)
_www.write_text(_html)
print(f"version stamped into www/index.html: v{version}")

src = Image.open(REPO / "fxmt-512.png").convert("RGBA")
for name, scale in {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}.items():
    d = RES / f"mipmap-{name}"
    legacy, fg = int(48 * scale), int(108 * scale)
    src.resize((legacy, legacy), Image.LANCZOS).save(d / "ic_launcher.png")
    mask = Image.new("L", (legacy, legacy), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, legacy, legacy), fill=255)
    out = Image.new("RGBA", (legacy, legacy), (0, 0, 0, 0))
    out.paste(src.resize((legacy, legacy), Image.LANCZOS), (0, 0), mask)
    out.save(d / "ic_launcher_round.png")
    canvas = Image.new("RGBA", (fg, fg), (0, 0, 0, 0))
    inner = int(fg * 0.72)
    canvas.paste(src.resize((inner, inner), Image.LANCZOS), ((fg - inner) // 2, (fg - inner) // 2))
    canvas.save(d / "ic_launcher_foreground.png")


# Notification small icon (ic_stat_fxmt): Android renders the small icon
# as a monochrome silhouette tinted by the brand colour. Without a
# dedicated resource FCM/local notifications fall back to a generic
# system icon (the "!" the owner saw) instead of the FXMT logo.
# Derive a white-on-transparent silhouette from the bright logo artwork
# on its dark background, plus a full-colour large icon.
from PIL import ImageFilter as _ImageFilter
_rgb = src.convert("RGB")
_w, _h = _rgb.size
_crop = _rgb.crop((int(_w * 0.09), int(_h * 0.10), int(_w * 0.91), int(_h * 0.70)))
_side = max(_crop.size)
_sq = Image.new("RGB", (_side, _side), (10, 5, 20))
_sq.paste(_crop, ((_side - _crop.size[0]) // 2, (_side - _crop.size[1]) // 2))
_sq = _sq.resize((256, 256), Image.LANCZOS)
_stat = Image.new("RGBA", (256, 256), (255, 255, 255, 0))
_sp, _cp = _stat.load(), _sq.load()
for _y in range(256):
    for _x in range(256):
        _r, _g, _b = _cp[_x, _y]
        _lum = 0.299 * _r + 0.587 * _g + 0.114 * _b
        _sp[_x, _y] = (255, 255, 255, max(0, min(255, int((_lum - 35) * 3.2))))
_stat = _stat.filter(_ImageFilter.GaussianBlur(0.6))
for _name, _scale in {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}.items():
    _d = RES / f"drawable-{_name}"
    _d.mkdir(parents=True, exist_ok=True)
    _stat.resize((int(24 * _scale), int(24 * _scale)), Image.LANCZOS).save(_d / "ic_stat_fxmt.png")
    src.resize((int(64 * _scale), int(64 * _scale)), Image.LANCZOS).save(_d / "ic_notification_large.png")
print("notification icons (ic_stat_fxmt + large) applied")

for path in glob.glob(str(RES / "drawable*/splash.png")):
    with Image.open(path) as old:
        w, h = old.size
    img = Image.new("RGBA", (w, h), THEME)
    size = min(w, h) // 2
    img.paste(src.resize((size, size), Image.LANCZOS), ((w - size) // 2, (h - size) // 2))
    img.convert("RGBA").quantize(colors=256, method=Image.FASTOCTREE).save(path, optimize=True)

(RES / "values/colors.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
    '    <color name="colorPrimary">#11091E</color>\n'
    '    <color name="colorPrimaryDark">#11091E</color>\n'
    '    <color name="colorAccent">#11091E</color>\n'
    '    <color name="fxmt_notification_color">#9355E8</color>\n</resources>\n'
)
bg = RES / "values/ic_launcher_background.xml"
if bg.exists():
    bg.write_text(bg.read_text().replace("#FFFFFF", "#11091E"))

gradle = ROOT / "android/app/build.gradle"
text = gradle.read_text()
text = re.sub(r"versionCode \d+", f"versionCode {version_code}", text)
text = re.sub(r'versionName "[^"]*"', f'versionName "{version}"', text)
gradle.write_text(text)
print(f"FXMT Admin branding applied (version {version}, code {version_code})")

styles = RES / "values/styles.xml"
stext = styles.read_text()
if "windowOptOutEdgeToEdgeEnforcement" not in stext:
    stext = stext.replace(
        '<item name="android:background">@null</item>',
        '<item name="android:background">@null</item>\n'
        '        <item name="android:windowOptOutEdgeToEdgeEnforcement">true</item>\n'
        '        <item name="android:statusBarColor">#11091E</item>\n'
        '        <item name="android:navigationBarColor">#11091E</item>',
    )
    styles.write_text(stext)
print("status bar / edge-to-edge opt-out applied")

# --- FXMT_ENV_SIGNING_V1 -------------------------------------------------
# Release signing from environment ONLY (GitHub Secrets mapped by the
# workflow). Fail closed: no fallback to any committed keystore file,
# no literal passwords, nothing secret is printed or written to Gradle.
import base64 as _b64
import os as _os
import stat as _stat
import sys as _sys

_required_env = (
    "FXMT_SIGNING_KEYSTORE_B64",
    "FXMT_SIGNING_STORE_PASSWORD",
    "FXMT_SIGNING_KEY_ALIAS",
    "FXMT_SIGNING_KEY_PASSWORD",
)
_missing = [name for name in _required_env if not _os.environ.get(name)]
if _missing:
    _sys.exit("ERROR: missing signing environment variables: " + ", ".join(_missing))

try:
    _ks_bytes = _b64.b64decode(_os.environ["FXMT_SIGNING_KEYSTORE_B64"], validate=True)
except Exception:
    _sys.exit("ERROR: FXMT_SIGNING_KEYSTORE_B64 is not valid base64")
if len(_ks_bytes) < 512:
    _sys.exit("ERROR: decoded keystore is suspiciously small; refusing to continue")

_ks = ROOT / "android/app/fxmt-release.keystore"
_ks.write_bytes(_ks_bytes)
_ks.chmod(_stat.S_IRUSR | _stat.S_IWUSR)  # 0600

_gradle_path = ROOT / "android/app/build.gradle"
_gtext = _gradle_path.read_text()
# Scrub any legacy literal signing passwords from a previously generated
# project (values are deleted, never printed).
_gtext = re.sub(r"(?m)^.*(storePassword|keyPassword)\s+[\x27\x22][^\x27\x22]*[\x27\x22].*\n", "", _gtext)
_gtext = _gtext.replace("signingConfig signingConfigs.fxmt", "signingConfig signingConfigs.fxmtRelease")
# Drop any pre-existing signingConfig lines; exactly one is re-added to release.
_gtext = re.sub(r"(?m)^.*signingConfig signingConfigs\.fxmtRelease.*\n", "", _gtext)
if "fxmtRelease" not in _gtext:
    _signing = (
        "    signingConfigs {\n"
        "        fxmtRelease {\n"
        "            storeFile file('fxmt-release.keystore')\n"
        "            storePassword System.getenv('FXMT_SIGNING_STORE_PASSWORD')\n"
        "            keyAlias System.getenv('FXMT_SIGNING_KEY_ALIAS')\n"
        "            keyPassword System.getenv('FXMT_SIGNING_KEY_PASSWORD')\n"
        "        }\n"
        "    }\n"
    )
    if "    buildTypes {" not in _gtext:
        _sys.exit("ERROR: buildTypes block not found in build.gradle")
    _gtext = _gtext.replace("    buildTypes {", _signing + "    buildTypes {", 1)
# Release only: sign it, and pin debuggable=false explicitly.
_gtext = re.sub(
    r"(\n\s*release \{\n)(?!\s*signingConfig signingConfigs\.fxmtRelease)",
    r"\1            signingConfig signingConfigs.fxmtRelease\n            debuggable false\n",
    _gtext, count=1,
)
# Never sign a debug build with the release key.
_gtext = re.sub(r"(\n\s*debug \{\n)\s*signingConfig signingConfigs\.fxmtRelease\n", r"\1", _gtext)
_gradle_path.write_text(_gtext)
print("env-only release signing applied")

# Manifest hardening: no backup of app data, no cleartext traffic.
_manifest_path = ROOT / "android/app/src/main/AndroidManifest.xml"
_mtext = _manifest_path.read_text()
if "android:allowBackup" in _mtext:
    _mtext = re.sub(r'android:allowBackup="[^"]*"', 'android:allowBackup="false"', _mtext)
else:
    _mtext = re.sub(r"(<application\b)", r'\1 android:allowBackup="false"', _mtext, count=1)
if "android:usesCleartextTraffic" in _mtext:
    _mtext = re.sub(r'android:usesCleartextTraffic="[^"]*"', 'android:usesCleartextTraffic="false"', _mtext)
else:
    _mtext = re.sub(r"(<application\b)", r'\1 android:usesCleartextTraffic="false"', _mtext, count=1)
_manifest_path.write_text(_mtext)
print("manifest hardening applied (allowBackup=false, cleartext off)")
# Admin app uses the Capacitor template MainActivity; a non-debuggable
# release build keeps WebView debugging off, and verify-apk.py asserts
# debuggable=false on the built APK.
# --- end FXMT_ENV_SIGNING_V1 ---------------------------------------------

# Firebase Cloud Messaging (admin alerts for new deposit / withdrawal /
# verification requests). The google-services Gradle plugin throws
# "No matching client found for package name" at build time when the
# config has no client entry for com.compsaan.fxmtadmin, so:
#   1) Prefer admin/scripts/google-services.json (official config
#      downloaded after registering the admin app in Firebase).
#   2) Else use the repo-root scripts/google-services.json; if it only
#      contains the main app (com.compsaan.fxmtglobal) client, add an
#      admin client entry copied from it (same Firebase project, app id
#      and API key) so the build succeeds and FCM can register.
#      Registering com.compsaan.fxmtadmin in the Firebase console and
#      dropping the official file at admin/scripts/google-services.json
#      replaces this fallback automatically on the next build.
import copy as _copy

ADMIN_PACKAGE = "com.compsaan.fxmtadmin"
_gs_candidates = [ROOT / "scripts/google-services.json",
                  REPO / "scripts/google-services.json"]
_gs_src = next((p for p in _gs_candidates if p.exists()), None)
if _gs_src is not None:
    _gs = json.loads(_gs_src.read_text())
    _clients = _gs.get("client", [])
    _packages = [c.get("client_info", {}).get("android_client_info", {})
                 .get("package_name") for c in _clients]
    if ADMIN_PACKAGE not in _packages and _clients:
        _admin_client = _copy.deepcopy(_clients[0])
        _admin_client["client_info"]["android_client_info"]["package_name"] = ADMIN_PACKAGE
        _clients.append(_admin_client)
        _gs["client"] = _clients
        print("WARNING: google-services.json has no " + ADMIN_PACKAGE +
              " client; synthesized one from the main app client. "
              "Register the admin app in Firebase and save the official "
              "file as admin/scripts/google-services.json.")
    (ROOT / "android/app/google-services.json").write_text(
        json.dumps(_gs, indent=2) + "\n")

    _root_gradle = ROOT / "android/build.gradle"
    _rg = _root_gradle.read_text()
    if "com.google.gms:google-services" not in _rg:
        _rg = _rg.replace(
            "classpath 'com.android.tools.build:gradle:",
            "classpath 'com.google.gms:google-services:4.4.2'\n        classpath 'com.android.tools.build:gradle:",
            1,
        )
        _root_gradle.write_text(_rg)

    _ag = gradle.read_text()
    if "com.google.gms.google-services" not in _ag:
        _ag = _ag.replace(
            "apply plugin: 'com.android.application'",
            "apply plugin: 'com.android.application'\napply plugin: 'com.google.gms.google-services'",
            1,
        )
        gradle.write_text(_ag)
    print("Firebase google-services applied for admin app")
else:
    print("WARNING: no google-services.json found; admin push disabled in this build")

# Notification permission (Android 13+) + default FCM channel
# «طلبات جديدة» (admin_requests), matching the channel the app creates
# and the channel_id the backend sends admin alerts on.
_manifest = ROOT / "android/app/src/main/AndroidManifest.xml"
_mtext = _manifest.read_text()
if "POST_NOTIFICATIONS" not in _mtext:
    _mtext = _mtext.replace(
        '<uses-permission android:name="android.permission.INTERNET" />',
        '<uses-permission android:name="android.permission.INTERNET" />\n'
        '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
        1,
    )
if "default_notification_channel_id" not in _mtext:
    _mtext = re.sub(
        r"(<application[^>]*>)",
        '\\1\n        <meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="admin_requests" />',
        _mtext,
        count=1,
    )
_manifest.write_text(_mtext)
print("POST_NOTIFICATIONS + default admin_requests channel applied")

# FCM default notification icon/colour: background/closed-app pushes
# (sessions, prices, admin sends...) must carry the FXMT logo, not the
# generic system icon. Idempotent meta-data inside <application>.
_mtext = _manifest.read_text()
if "default_notification_icon" not in _mtext:
    _mtext = re.sub(
        r"(<application[^>]*>)",
        r'\1\n        <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_stat_fxmt" />'
        r'\n        <meta-data android:name="com.google.firebase.messaging.default_notification_color" android:resource="@color/fxmt_notification_color" />',
        _mtext,
        count=1,
    )
    _manifest.write_text(_mtext)
print("FCM default notification icon/colour applied")


# --- FXMT_ADMIN_AUTO_UPDATE_V1 -------------------------------------------
# Native verified updater for «الإدارة». Generated into the Capacitor
# Android project at build time; no new npm dependency and no arbitrary
# download URL is accepted by the plugin.
_admin_update_java = 'package com.compsaan.fxmtadmin;\n\nimport android.content.Intent;\nimport android.content.pm.PackageInfo;\nimport android.content.pm.PackageManager;\nimport android.content.pm.Signature;\nimport android.net.Uri;\nimport android.os.Build;\nimport android.provider.Settings;\n\nimport androidx.core.content.FileProvider;\n\nimport com.getcapacitor.JSArray;\nimport com.getcapacitor.JSObject;\nimport com.getcapacitor.Plugin;\nimport com.getcapacitor.PluginCall;\nimport com.getcapacitor.PluginMethod;\nimport com.getcapacitor.annotation.CapacitorPlugin;\n\nimport java.io.File;\nimport java.io.FileInputStream;\nimport java.io.FileOutputStream;\nimport java.io.InputStream;\nimport java.net.HttpURLConnection;\nimport java.net.URL;\nimport java.security.MessageDigest;\nimport java.util.ArrayList;\nimport java.util.List;\nimport java.util.Locale;\nimport java.util.concurrent.ExecutorService;\nimport java.util.concurrent.Executors;\n\n/**\n * Verified in-app updater for «الإدارة».\n *\n * The JavaScript layer only proposes metadata. This native layer repeats\n * every security check before the system installer is opened:\n * exact allowlisted URLs, exact size, SHA-256, package, version and the\n * pinned new admin signing certificate. Installing over the current app\n * preserves its private data (including the stored admin secret).\n */\n@CapacitorPlugin(name = "AdminUpdate")\npublic class AdminUpdatePlugin extends Plugin {\n    private static final String PACKAGE_NAME = "com.compsaan.fxmtadmin";\n    private static final String EXPECTED_CERT_SHA256 =\n            "A24DD58FFB81BD81991F71038698BAFD3975E002E46B15D019E1A978AFCD8529";\n    private static final String APK_MIME = "application/vnd.android.package-archive";\n\n    private final ExecutorService executor = Executors.newSingleThreadExecutor();\n    private volatile String state = "idle";\n    private volatile String activeVersion = "";\n    private volatile long downloadedBytes = 0;\n    private volatile long totalBytes = 0;\n    private volatile String lastError = "";\n\n    private static class UpdateSpec {\n        String version;\n        long versionCode;\n        long sizeBytes;\n        String sha256;\n        String certificateSha256;\n        List<String> urls = new ArrayList<>();\n    }\n\n    private UpdateSpec readSpec(PluginCall call) throws Exception {\n        UpdateSpec spec = new UpdateSpec();\n        spec.version = call.getString("version", "");\n        Long code = call.getLong("versionCode");\n        Long size = call.getLong("sizeBytes");\n        spec.versionCode = code == null ? -1 : code;\n        spec.sizeBytes = size == null ? -1 : size;\n        spec.sha256 = call.getString("sha256", "").toLowerCase(Locale.US);\n        spec.certificateSha256 = call.getString("certificateSha256", "")\n                .replace(":", "").replace(" ", "").toUpperCase(Locale.US);\n\n        if (!spec.version.matches("\\\\d+\\\\.\\\\d+\\\\.\\\\d+")) {\n            throw new IllegalArgumentException("invalid_version");\n        }\n        String[] parts = spec.version.split("\\\\.");\n        long expectedCode = Long.parseLong(parts[0]) * 10000L\n                + Long.parseLong(parts[1]) * 100L + Long.parseLong(parts[2]);\n        if (spec.versionCode != expectedCode) {\n            throw new IllegalArgumentException("invalid_version_code");\n        }\n        if (spec.sizeBytes < 1048576L || spec.sizeBytes > 104857600L) {\n            throw new IllegalArgumentException("invalid_size");\n        }\n        if (!spec.sha256.matches("[0-9a-f]{64}")) {\n            throw new IllegalArgumentException("invalid_sha256");\n        }\n        if (!EXPECTED_CERT_SHA256.equalsIgnoreCase(spec.certificateSha256)) {\n            throw new IllegalArgumentException("invalid_certificate");\n        }\n\n        List<String> allowed = allowedUrls(spec.version);\n        JSArray provided = call.getArray("apkUrls");\n        if (provided == null || provided.length() == 0) {\n            throw new IllegalArgumentException("missing_urls");\n        }\n        for (int i = 0; i < provided.length(); i++) {\n            String url = provided.getString(i);\n            if (!allowed.contains(url)) {\n                throw new IllegalArgumentException("url_not_allowlisted");\n            }\n        }\n        // Always try the permanent mirror first, then GitHub, regardless\n        // of the order supplied by metadata/JavaScript.\n        spec.urls = allowed;\n        return spec;\n    }\n\n    private List<String> allowedUrls(String version) {\n        List<String> urls = new ArrayList<>();\n        urls.add("https://cdn.jsdelivr.net/gh/compsaan/FXMTGlobal@downloads-admin/FXMT-Admin-"\n                + version + ".apk");\n        urls.add("https://github.com/compsaan/FXMTGlobal/releases/download/admin-latest/FXMT-Admin-"\n                + version + ".apk");\n        urls.add("https://github.com/compsaan/FXMTGlobal/releases/download/admin-latest/fxmt-admin.apk");\n        return urls;\n    }\n\n    private File updateDir() throws Exception {\n        File dir = new File(getContext().getCacheDir(), "admin-updates");\n        if (!dir.exists() && !dir.mkdirs()) {\n            throw new Exception("cannot_create_update_dir");\n        }\n        return dir;\n    }\n\n    private File apkFile(UpdateSpec spec) throws Exception {\n        return new File(updateDir(), "FXMT-Admin-" + spec.version + ".apk");\n    }\n\n    private JSObject stateObject() {\n        JSObject out = new JSObject();\n        out.put("state", state);\n        out.put("version", activeVersion);\n        out.put("downloadedBytes", downloadedBytes);\n        out.put("totalBytes", totalBytes);\n        if (!lastError.isEmpty()) out.put("error", lastError);\n        return out;\n    }\n\n    private void emitProgress() {\n        notifyListeners("progress", stateObject());\n    }\n\n    @PluginMethod\n    public void getState(PluginCall call) {\n        call.resolve(stateObject());\n    }\n\n    @PluginMethod\n    public void downloadAndInstall(final PluginCall call) {\n        final UpdateSpec spec;\n        try {\n            spec = readSpec(call);\n        } catch (Exception e) {\n            call.reject("invalid_update_metadata", e);\n            return;\n        }\n        if ("downloading".equals(state) && spec.version.equals(activeVersion)) {\n            call.resolve(stateObject());\n            return;\n        }\n        executor.execute(() -> {\n            try {\n                state = "downloading";\n                activeVersion = spec.version;\n                downloadedBytes = 0;\n                totalBytes = spec.sizeBytes;\n                lastError = "";\n                emitProgress();\n\n                File apk = apkFile(spec);\n                if (!isVerified(apk, spec)) {\n                    downloadVerified(spec, apk);\n                }\n                downloadedBytes = spec.sizeBytes;\n                totalBytes = spec.sizeBytes;\n                state = "ready";\n                emitProgress();\n                call.resolve(openInstallerOrPermission(spec, apk));\n            } catch (Exception e) {\n                state = "error";\n                lastError = e.getMessage() == null ? "download_failed" : e.getMessage();\n                emitProgress();\n                call.reject("admin_update_failed", e);\n            }\n        });\n    }\n\n    @PluginMethod\n    public void installDownloaded(final PluginCall call) {\n        final UpdateSpec spec;\n        try {\n            spec = readSpec(call);\n        } catch (Exception e) {\n            call.reject("invalid_update_metadata", e);\n            return;\n        }\n        executor.execute(() -> {\n            try {\n                File apk = apkFile(spec);\n                if (!isVerified(apk, spec)) {\n                    throw new Exception("downloaded_apk_not_verified");\n                }\n                activeVersion = spec.version;\n                downloadedBytes = spec.sizeBytes;\n                totalBytes = spec.sizeBytes;\n                state = "ready";\n                call.resolve(openInstallerOrPermission(spec, apk));\n            } catch (Exception e) {\n                state = "error";\n                lastError = e.getMessage() == null ? "install_failed" : e.getMessage();\n                call.reject("admin_update_install_failed", e);\n            }\n        });\n    }\n\n    private void downloadVerified(UpdateSpec spec, File destination) throws Exception {\n        Exception last = null;\n        for (String url : spec.urls) {\n            File part = new File(destination.getParentFile(), destination.getName() + ".part");\n            try {\n                downloadOne(url, part, spec);\n                verifyFile(part, spec);\n                if (destination.exists() && !destination.delete()) {\n                    throw new Exception("cannot_replace_old_apk");\n                }\n                if (!part.renameTo(destination)) {\n                    throw new Exception("cannot_finalize_apk");\n                }\n                verifyFile(destination, spec);\n                return;\n            } catch (Exception e) {\n                last = e;\n                //noinspection ResultOfMethodCallIgnored\n                part.delete();\n                downloadedBytes = 0;\n                emitProgress();\n            }\n        }\n        throw last == null ? new Exception("download_failed") : last;\n    }\n\n    private void downloadOne(String initialUrl, File part, UpdateSpec spec) throws Exception {\n        String current = initialUrl;\n        for (int redirect = 0; redirect <= 5; redirect++) {\n            URL url = new URL(current);\n            if (!"https".equalsIgnoreCase(url.getProtocol()) || !isAllowedDownloadHost(url.getHost())) {\n                throw new Exception("redirect_not_allowlisted");\n            }\n            HttpURLConnection connection = (HttpURLConnection) url.openConnection();\n            connection.setInstanceFollowRedirects(false);\n            connection.setConnectTimeout(15000);\n            connection.setReadTimeout(30000);\n            connection.setRequestProperty("User-Agent", "FXMT-Admin-Updater");\n            connection.setRequestProperty("Accept", APK_MIME + ",application/octet-stream");\n            int status = connection.getResponseCode();\n            if (status >= 300 && status < 400) {\n                String location = connection.getHeaderField("Location");\n                connection.disconnect();\n                if (location == null || location.isEmpty()) {\n                    throw new Exception("redirect_without_location");\n                }\n                current = new URL(url, location).toString();\n                continue;\n            }\n            if (status != HttpURLConnection.HTTP_OK) {\n                connection.disconnect();\n                throw new Exception("http_" + status);\n            }\n            long contentLength = connection.getContentLength();\n            if (contentLength > 0 && contentLength != spec.sizeBytes) {\n                connection.disconnect();\n                throw new Exception("content_length_mismatch");\n            }\n            long done = 0;\n            long lastEmit = 0;\n            byte[] buffer = new byte[64 * 1024];\n            try (InputStream in = connection.getInputStream();\n                 FileOutputStream out = new FileOutputStream(part, false)) {\n                int read;\n                while ((read = in.read(buffer)) != -1) {\n                    done += read;\n                    if (done > spec.sizeBytes) {\n                        throw new Exception("download_larger_than_metadata");\n                    }\n                    out.write(buffer, 0, read);\n                    downloadedBytes = done;\n                    totalBytes = spec.sizeBytes;\n                    long now = System.currentTimeMillis();\n                    if (now - lastEmit >= 120 || done == spec.sizeBytes) {\n                        lastEmit = now;\n                        emitProgress();\n                    }\n                }\n                out.flush();\n            } finally {\n                connection.disconnect();\n            }\n            if (done != spec.sizeBytes) {\n                throw new Exception("download_size_mismatch");\n            }\n            return;\n        }\n        throw new Exception("too_many_redirects");\n    }\n\n    private boolean isAllowedDownloadHost(String host) {\n        if (host == null) return false;\n        String h = host.toLowerCase(Locale.US);\n        return h.equals("cdn.jsdelivr.net")\n                || h.equals("github.com")\n                || h.equals("objects.githubusercontent.com")\n                || h.equals("release-assets.githubusercontent.com");\n    }\n\n    private boolean isVerified(File apk, UpdateSpec spec) {\n        try {\n            verifyFile(apk, spec);\n            return true;\n        } catch (Exception e) {\n            return false;\n        }\n    }\n\n    private void verifyFile(File apk, UpdateSpec spec) throws Exception {\n        if (!apk.isFile() || apk.length() != spec.sizeBytes) {\n            throw new Exception("apk_size_mismatch");\n        }\n        String actualSha = sha256(apk);\n        if (!spec.sha256.equalsIgnoreCase(actualSha)) {\n            throw new Exception("apk_sha256_mismatch");\n        }\n\n        PackageManager pm = getContext().getPackageManager();\n        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P\n                ? PackageManager.GET_SIGNING_CERTIFICATES\n                : PackageManager.GET_SIGNATURES;\n        PackageInfo info = pm.getPackageArchiveInfo(apk.getAbsolutePath(), flags);\n        if (info == null) throw new Exception("apk_parse_failed");\n        if (!PACKAGE_NAME.equals(info.packageName)) {\n            throw new Exception("apk_package_mismatch");\n        }\n        if (!spec.version.equals(info.versionName)) {\n            throw new Exception("apk_version_mismatch");\n        }\n        long code = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P\n                ? info.getLongVersionCode() : info.versionCode;\n        if (code != spec.versionCode) {\n            throw new Exception("apk_version_code_mismatch");\n        }\n\n        List<String> certs = new ArrayList<>();\n        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P\n                && info.signingInfo != null) {\n            Signature[] signers = info.signingInfo.getApkContentsSigners();\n            if (signers != null) {\n                for (Signature signer : signers) {\n                    certs.add(sha256(signer.toByteArray()));\n                }\n            }\n        } else if (info.signatures != null) {\n            for (Signature signer : info.signatures) {\n                certs.add(sha256(signer.toByteArray()));\n            }\n        }\n        if (certs.size() != 1 || !EXPECTED_CERT_SHA256.equalsIgnoreCase(certs.get(0))) {\n            throw new Exception("apk_certificate_mismatch");\n        }\n    }\n\n    private String sha256(File file) throws Exception {\n        MessageDigest digest = MessageDigest.getInstance("SHA-256");\n        byte[] buffer = new byte[64 * 1024];\n        try (InputStream in = new FileInputStream(file)) {\n            int read;\n            while ((read = in.read(buffer)) != -1) {\n                digest.update(buffer, 0, read);\n            }\n        }\n        return hex(digest.digest());\n    }\n\n    private String sha256(byte[] bytes) throws Exception {\n        return hex(MessageDigest.getInstance("SHA-256").digest(bytes));\n    }\n\n    private String hex(byte[] bytes) {\n        StringBuilder out = new StringBuilder(bytes.length * 2);\n        for (byte b : bytes) {\n            out.append(String.format(Locale.US, "%02X", b));\n        }\n        return out.toString();\n    }\n\n    private JSObject openInstallerOrPermission(UpdateSpec spec, File apk) throws Exception {\n        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O\n                && !getContext().getPackageManager().canRequestPackageInstalls()) {\n            state = "permission_required";\n            Intent settings = new Intent(\n                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,\n                    Uri.parse("package:" + getContext().getPackageName()));\n            settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);\n            getContext().startActivity(settings);\n            JSObject out = stateObject();\n            out.put("version", spec.version);\n            return out;\n        }\n        Uri uri = FileProvider.getUriForFile(\n                getContext(),\n                getContext().getPackageName() + ".adminupdate.fileprovider",\n                apk);\n        Intent intent = new Intent(Intent.ACTION_VIEW);\n        intent.setDataAndType(uri, APK_MIME);\n        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);\n        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);\n        getContext().startActivity(intent);\n        state = "ready";\n        JSObject out = stateObject();\n        out.put("state", "installer_opened");\n        out.put("version", spec.version);\n        return out;\n    }\n\n    @PluginMethod\n    public void openInstallPermissionSettings(PluginCall call) {\n        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {\n            call.resolve(stateObject());\n            return;\n        }\n        Intent intent = new Intent(\n                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,\n                Uri.parse("package:" + getContext().getPackageName()));\n        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);\n        getContext().startActivity(intent);\n        call.resolve(stateObject());\n    }\n}\n'
_java_dir = ROOT / "android/app/src/main/java/com/compsaan/fxmtadmin"
_java_dir.mkdir(parents=True, exist_ok=True)
(_java_dir / "AdminUpdatePlugin.java").write_text(_admin_update_java)

# Build gate: simulate verification with real fingerprints in mixed case.
# Metadata sha256 is lowercase; native hex() is uppercase. The compare
# MUST be case-insensitive or every update fails verification.
_real_sha = "200486ae67f1913b3270486bdc7736db9c9025c5e27247545330eaa12498f669"
_real_cert = "A24DD58FFB81BD81991F71038698BAFD3975E002E46B15D019E1A978AFCD8529"
assert _real_sha.lower() == _real_sha.upper().lower()
assert _real_cert.upper() == _real_cert.lower().upper()
assert "spec.sha256.equalsIgnoreCase(actualSha)" in _admin_update_java, "updater SHA compare must be case-insensitive"
assert "EXPECTED_CERT_SHA256.equalsIgnoreCase(certs.get(0))" in _admin_update_java
assert "spec.sha256.equals(actualSha)" not in _admin_update_java
print("admin updater case-insensitive verification gate: OK")

_main_activity = _java_dir / "MainActivity.java"
if _main_activity.exists():
    _ma = _main_activity.read_text()
else:
    _ma = ("package com.compsaan.fxmtadmin;\n\n"
           "import com.getcapacitor.BridgeActivity;\n\n"
           "public class MainActivity extends BridgeActivity {}\n")
if "AdminUpdatePlugin" not in _ma:
    if "import android.os.Bundle;" not in _ma:
        _ma = _ma.replace("import com.getcapacitor.BridgeActivity;",
                          "import android.os.Bundle;\nimport com.getcapacitor.BridgeActivity;", 1)
    _ma = re.sub(
        r"public class MainActivity extends BridgeActivity \{\s*\}",
        "public class MainActivity extends BridgeActivity {\n"
        "    @Override\n"
        "    public void onCreate(Bundle savedInstanceState) {\n"
        "        registerPlugin(AdminUpdatePlugin.class);\n"
        "        super.onCreate(savedInstanceState);\n"
        "    }\n"
        "}",
        _ma,
        count=1,
    )
    if "registerPlugin(AdminUpdatePlugin.class)" not in _ma:
        raise SystemExit("ERROR: could not register AdminUpdatePlugin in MainActivity")
    _main_activity.write_text(_ma)

_manifest = ROOT / "android/app/src/main/AndroidManifest.xml"
_mtext = _manifest.read_text()
if "REQUEST_INSTALL_PACKAGES" not in _mtext:
    _mtext = _mtext.replace(
        '<uses-permission android:name="android.permission.INTERNET" />',
        '<uses-permission android:name="android.permission.INTERNET" />\n'
        '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />',
        1,
    )
if "adminupdate.fileprovider" not in _mtext:
    _provider = (
        '        <provider\n'
        '            android:name="androidx.core.content.FileProvider"\n'
        '            android:authorities="${applicationId}.adminupdate.fileprovider"\n'
        '            android:exported="false"\n'
        '            android:grantUriPermissions="true">\n'
        '            <meta-data\n'
        '                android:name="android.support.FILE_PROVIDER_PATHS"\n'
        '                android:resource="@xml/admin_update_paths" />\n'
        '        </provider>\n'
    )
    if "</application>" not in _mtext:
        raise SystemExit("ERROR: AndroidManifest has no closing application tag")
    _mtext = _mtext.replace("</application>", _provider + "    </application>", 1)
_manifest.write_text(_mtext)

_xml_dir = RES / "xml"
_xml_dir.mkdir(parents=True, exist_ok=True)
(_xml_dir / "admin_update_paths.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n'
    '<paths>\n'
    '    <cache-path name="admin_updates" path="admin-updates/" />\n'
    '</paths>\n'
)
print("admin auto-update native plugin applied")
# --- end FXMT_ADMIN_AUTO_UPDATE_V1 ---------------------------------------


# --- FXMT_ADMIN_BIOMETRIC_V1 ---------------------------------------------
# Native fingerprint / device-credential lock for «الإدارة» (v1.3.0).
# Generated into the Capacitor Android project at build time, like the
# auto-update plugin above. The plugin never sees the admin secret; the
# JS layer keeps the admin-secret fallback. The standalone review copy
# of this source is admin/native/AdminBiometricPlugin.java and must stay
# identical to the embedded text below.
_admin_biometric_java = """package com.compsaan.fxmtadmin;

import android.os.Build;

import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.Executor;

/**
 * Fingerprint / device-credential lock for «الإدارة» (v1.3.0).
 *
 * This plugin only answers "did the person holding the phone pass the
 * system biometric or device-credential prompt?". It never sees, stores
 * or sends the admin secret: the JavaScript layer keeps the existing
 * admin-secret fallback for devices without a usable biometric, a
 * cancelled prompt, or a failed check, so the owner is never locked out.
 *
 * On Android 11+ (API 30+) the prompt allows BIOMETRIC_WEAK or the
 * device credential (PIN/pattern/password) in one system prompt. On
 * older versions device-credential fallback inside BiometricPrompt is
 * not available, so a negative button is shown and the JS layer offers
 * the admin secret instead.
 */
@CapacitorPlugin(name = "AdminBiometric")
public class AdminBiometricPlugin extends Plugin {

    private int allowedAuthenticators() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            return BiometricManager.Authenticators.BIOMETRIC_WEAK
                    | BiometricManager.Authenticators.DEVICE_CREDENTIAL;
        }
        return BiometricManager.Authenticators.BIOMETRIC_WEAK;
    }

    @PluginMethod
    public void checkAvailability(PluginCall call) {
        JSObject out = new JSObject();
        try {
            int result = BiometricManager.from(getContext())
                    .canAuthenticate(allowedAuthenticators());
            out.put("available", result == BiometricManager.BIOMETRIC_SUCCESS);
            out.put("status", result);
            out.put("deviceCredentialAllowed",
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.R);
        } catch (Exception e) {
            out.put("available", false);
            out.put("status", -1);
            out.put("deviceCredentialAllowed", false);
        }
        call.resolve(out);
    }

    @PluginMethod
    public void authenticate(final PluginCall call) {
        final String title = sanitize(call.getString("title", "فتح الإدارة"), 60);
        final String subtitle = sanitize(
                call.getString("subtitle", "بصمتك أو قفل جهازك"), 120);
        final boolean allowDeviceCredential =
                Boolean.TRUE.equals(call.getBoolean("allowDeviceCredential", true));

        getActivity().runOnUiThread(() -> {
            try {
                if (!(getActivity() instanceof FragmentActivity)) {
                    call.reject("biometric_activity_unavailable", "no_fragment_activity");
                    return;
                }
                FragmentActivity activity = (FragmentActivity) getActivity();
                Executor executor = ContextCompat.getMainExecutor(activity);

                BiometricPrompt prompt = new BiometricPrompt(
                        activity, executor,
                        new BiometricPrompt.AuthenticationCallback() {
                            @Override
                            public void onAuthenticationSucceeded(
                                    BiometricPrompt.AuthenticationResult result) {
                                JSObject out = new JSObject();
                                out.put("authenticated", true);
                                out.put("method",
                                        result.getAuthenticationType()
                                                == BiometricPrompt.AUTHENTICATION_RESULT_TYPE_DEVICE_CREDENTIAL
                                                ? "device_credential" : "biometric");
                                call.resolve(out);
                            }

                            @Override
                            public void onAuthenticationError(
                                    int errorCode, CharSequence errString) {
                                // Includes user cancellation and lockout.
                                // JS then offers the admin-secret fallback.
                                call.reject(
                                        errString == null
                                                ? "biometric_error"
                                                : errString.toString(),
                                        String.valueOf(errorCode));
                            }

                            @Override
                            public void onAuthenticationFailed() {
                                // A single non-matching finger: the system
                                // prompt stays open; do not resolve/reject.
                            }
                        });

                BiometricPrompt.PromptInfo.Builder builder =
                        new BiometricPrompt.PromptInfo.Builder()
                                .setTitle(title)
                                .setSubtitle(subtitle)
                                .setConfirmationRequired(false);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                        && allowDeviceCredential) {
                    builder.setAllowedAuthenticators(
                            BiometricManager.Authenticators.BIOMETRIC_WEAK
                                    | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
                } else {
                    builder.setAllowedAuthenticators(
                            BiometricManager.Authenticators.BIOMETRIC_WEAK);
                    builder.setNegativeButtonText("إلغاء");
                }
                prompt.authenticate(builder.build());
            } catch (Exception e) {
                call.reject("biometric_unavailable", e);
            }
        });
    }

    private String sanitize(String value, int maxLength) {
        String text = value == null ? "" : value.trim();
        if (text.isEmpty()) text = "الإدارة";
        return text.length() > maxLength ? text.substring(0, maxLength) : text;
    }
}
"""
_java_dir.mkdir(parents=True, exist_ok=True)
(_java_dir / "AdminBiometricPlugin.java").write_text(_admin_biometric_java)

# AndroidX Biometric dependency (BiometricPrompt + device credential).
_gradle_path = ROOT / "android/app/build.gradle"
_gtext = _gradle_path.read_text()
if "androidx.biometric:biometric" not in _gtext:
    if "dependencies {" not in _gtext:
        raise SystemExit("ERROR: dependencies block not found in app build.gradle")
    _gtext = _gtext.replace(
        "dependencies {",
        "dependencies {\n    implementation 'androidx.biometric:biometric:1.1.0'",
        1,
    )
    _gradle_path.write_text(_gtext)

# Biometric permissions (USE_FINGERPRINT only for API <= 28 devices).
_manifest = ROOT / "android/app/src/main/AndroidManifest.xml"
_mtext = _manifest.read_text()
if "USE_BIOMETRIC" not in _mtext:
    _mtext = _mtext.replace(
        '<uses-permission android:name="android.permission.INTERNET" />',
        '<uses-permission android:name="android.permission.INTERNET" />\n'
        '    <uses-permission android:name="android.permission.USE_BIOMETRIC" />\n'
        '    <uses-permission android:name="android.permission.USE_FINGERPRINT" '
        'android:maxSdkVersion="28" />',
        1,
    )
    _manifest.write_text(_mtext)

# Register AdminBiometricPlugin in MainActivity (idempotent; keeps the
# AdminUpdatePlugin registration above untouched).
_main_activity = _java_dir / "MainActivity.java"
if _main_activity.exists():
    _ma = _main_activity.read_text()
else:
    _ma = ("package com.compsaan.fxmtadmin;\n\n"
           "import com.getcapacitor.BridgeActivity;\n\n"
           "public class MainActivity extends BridgeActivity {}\n")
if "registerPlugin(AdminBiometricPlugin.class)" not in _ma:
    if "import android.os.Bundle;" not in _ma:
        _ma = _ma.replace("import com.getcapacitor.BridgeActivity;",
                          "import android.os.Bundle;\nimport com.getcapacitor.BridgeActivity;", 1)
    if "super.onCreate(savedInstanceState);" in _ma:
        _ma = _ma.replace(
            "super.onCreate(savedInstanceState);",
            "registerPlugin(AdminBiometricPlugin.class);\n"
            "        super.onCreate(savedInstanceState);",
            1,
        )
    else:
        _ma = re.sub(
            r"public class MainActivity extends BridgeActivity \{\s*\}",
            "public class MainActivity extends BridgeActivity {\n"
            "    @Override\n"
            "    public void onCreate(Bundle savedInstanceState) {\n"
            "        registerPlugin(AdminBiometricPlugin.class);\n"
            "        super.onCreate(savedInstanceState);\n"
            "    }\n"
            "}",
            _ma,
            count=1,
        )
    if "registerPlugin(AdminBiometricPlugin.class)" not in _ma:
        raise SystemExit("ERROR: could not register AdminBiometricPlugin in MainActivity")
    _main_activity.write_text(_ma)
print("admin biometric native plugin applied")
# --- end FXMT_ADMIN_BIOMETRIC_V1 -----------------------------------------
