#!/usr/bin/env python3
"""Apply FXMT branding to the Capacitor-generated android/ project.

Run after `cap add android`. Generates launcher icons and splash screens
from fxmt-512.png, sets the theme colour and the app version. Keeping this
as a script means the binary android/ assets do not need to be committed;
CI regenerates them on every build.
"""
import glob
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "android/app/src/main/res"
THEME = (0x11, 0x09, 0x1E, 255)

version = json.loads((ROOT / "package.json").read_text())["version"]
parts = [int(p) for p in version.split(".")]
while len(parts) < 3:
    parts.append(0)
version_code = parts[0] * 10000 + parts[1] * 100 + parts[2]

src = Image.open(ROOT / "fxmt-512.png").convert("RGBA")
for name, scale in {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}.items():
    d = RES / f"mipmap-{name}"
    legacy, fg = int(48 * scale), int(108 * scale)
    src.resize((legacy, legacy), Image.LANCZOS).save(d / "ic_launcher.png")
    icon = src.resize((legacy, legacy), Image.LANCZOS)
    mask = Image.new("L", (legacy, legacy), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, legacy, legacy), fill=255)
    out = Image.new("RGBA", (legacy, legacy), (0, 0, 0, 0))
    out.paste(icon, (0, 0), mask)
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

# Startup splash (owner-approved preview, 2026-12-15): clean white
# background, the unchanged FXMT icon, name, tagline and a slim loading
# bar. Generated at each density so it stays sharp on every phone.
from PIL import ImageFont as _ImageFont

def _splash_font(size, bold=True):
    for cand in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold
        else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold
        else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ):
        try:
            return _ImageFont.truetype(cand, max(10, int(size)))
        except Exception:
            pass
    return _ImageFont.load_default()

_logo = src.crop((28, 28, 484, 484))
for path in glob.glob(str(RES / "drawable*/splash.png")):
    with Image.open(path) as old:
        w, h = old.size
    dark = "night" in path
    img = Image.new("RGBA", (w, h), (17, 9, 30, 255) if dark else (255, 255, 255, 255))
    u = min(w, h) / 540.0
    size = int(180 * u)
    cy = int(h * 0.30)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], int(48 * u), fill=255)
    icon = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    icon.paste(_logo.resize((size, size), Image.LANCZOS), (0, 0), mask)
    img.alpha_composite(icon, ((w - size) // 2, cy))
    ImageDraw.Draw(img).rounded_rectangle(
        [(w - size) // 2 - int(7 * u), cy - int(7 * u), (w + size) // 2 + int(7 * u), cy + size + int(7 * u)],
        int(55 * u), outline=(1, 71, 255, 255), width=max(2, int(7 * u)))
    draw = ImageDraw.Draw(img)
    for text, ty, tsize, bold, fill in (
        ("FXMT Global", cy + size + int(42 * u), 34, True, (255, 255, 255, 255) if dark else (0, 0, 0, 255)),
    ):
        font = _splash_font(tsize * u, bold)
        box = draw.textbbox((0, 0), text, font=font)
        draw.text(((w - (box[2] - box[0])) / 2 - box[0], ty), text, font=font, fill=fill)
    dot_y = int(h * 0.84)
    dot_colors = [(233, 213, 255, 255), (192, 132, 252, 255), (217, 70, 239, 255)] if dark else \
        [(191, 219, 254, 255), (59, 130, 246, 255), (1, 71, 255, 255)]
    for i, color in enumerate(dot_colors):
        cx = w // 2 + int((i - 1) * 32 * u)
        r = max(3, int(8 * u))
        draw.ellipse([cx - r, dot_y - r, cx + r, dot_y + r], fill=color)
    img.save(path)
print("white startup splash applied")

(RES / "values/colors.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
    '    <color name="colorPrimary">#11091E</color>\n'
    '    <color name="colorPrimaryDark">#11091E</color>\n'
    '    <color name="colorAccent">#11091E</color>\n'
    '    <color name="fxmt_notification_color">#9355E8</color>\n</resources>\n'
)
bg = RES / "values/ic_launcher_background.xml"
bg.write_text(bg.read_text().replace("#FFFFFF", "#11091E"))

gradle = ROOT / "android/app/build.gradle"
text = gradle.read_text()
text = re.sub(r"versionCode \d+", f"versionCode {version_code}", text)
text = re.sub(r'versionName "[^"]*"', f'versionName "{version}"', text)
gradle.write_text(text)
print(f"FXMT Global Android branding applied (version {version}, code {version_code})")

# Keep WebView below the status bar (no edge-to-edge overlap with the clock).
styles = RES / "values/styles.xml"
stext = styles.read_text()
if "windowOptOutEdgeToEdgeEnforcement" not in stext:
    stext = stext.replace(
        '<item name="android:background">@null</item>',
        '<item name="android:background">@null</item>\n'
        '        <item name="android:windowOptOutEdgeToEdgeEnforcement">true</item>\n'
        '        <item name="android:statusBarColor">#11091E</item>\n'
        '        <item name="android:navigationBarColor">#11091E</item>\n'
        '        <item name="android:windowBackground">#FFFFFF</item>',
    )
    styles.write_text(stext)
print("status bar / edge-to-edge opt-out applied")
_sd = RES / "drawable-xxxhdpi"
_sd.mkdir(parents=True, exist_ok=True)
_splash_icon = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
_splash_icon.save(_sd / "ic_splash.png")
for _dir, _bg in (("values-v31", "#FFFFFF"), ("values-night-v31", "#FFFFFF")):
    _d = RES / _dir
    _d.mkdir(parents=True, exist_ok=True)
    (_d / "styles.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
        '    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">\n'
        f'        <item name="android:windowSplashScreenBackground">{_bg}</item>\n'
        '        <item name="android:windowSplashScreenAnimatedIcon">@drawable/ic_splash</item>\n'
        f'        <item name="android:windowSplashScreenIconBackgroundColor">{_bg}</item>\n'
        '        <item name="android:windowBackground">#FFFFFF</item>\n'
        '    </style>\n</resources>\n')
_dd = RES / "drawable"; _dd.mkdir(parents=True, exist_ok=True)
(_dd / "splash_bg.xml").write_text('<?xml version="1.0" encoding="utf-8"?>\n<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n    <item android:drawable="@android:color/white" />\n    <item><bitmap android:src="@drawable/splash" android:gravity="center" /></item>\n</layer-list>\n')
print("Android 12 splash icon applied")
print("splash ready")

# FINAL (v2.5.0+, new main key via FXMT_MAIN_* secrets; workflow maps env).
# Delete this path after the transition window.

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
# WebView debugging explicitly off: apply-signing-patch.py inserts
# WebView.setWebContentsDebuggingEnabled(false) into the MainActivity
# template written later in this script (release is also non-debuggable).
# --- end FXMT_ENV_SIGNING_V1 ---------------------------------------------

# In-app update install: the app downloads the new APK itself and hands it
# to Android's package installer (ACTION_VIEW via FileOpener/FileProvider).
# Android 8+ requires this permission declaration; the user grants
# "install unknown apps" for FXMT Global once when first prompted.
_manifest = ROOT / "android/app/src/main/AndroidManifest.xml"
_mtext = _manifest.read_text()
if "REQUEST_INSTALL_PACKAGES" not in _mtext:
    _mtext = _mtext.replace(
        '<uses-permission android:name="android.permission.INTERNET" />',
        '<uses-permission android:name="android.permission.INTERNET" />\n'
        '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />',
        1,
    )
    _manifest.write_text(_mtext)
print("REQUEST_INSTALL_PACKAGES permission applied")

# Firebase Cloud Messaging (push notifications). scripts/google-services.json
# is the Firebase Android config (not a secret); copy it into the generated
# app module and apply the google-services Gradle plugin. Idempotent.
import shutil as _shutil
_gs_src = ROOT / "scripts/google-services.json"
if _gs_src.exists():
    _shutil.copyfile(_gs_src, ROOT / "android/app/google-services.json")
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
    print("Firebase google-services applied")

# Identity-verification camera capture (@capacitor/camera). The plugin
# declares its own permissions too, but state CAMERA explicitly and mark
# the camera feature optional so the app still installs without one.
_mtext = _manifest.read_text()
if "android.permission.CAMERA" not in _mtext:
    _mtext = _mtext.replace(
        '<uses-permission android:name="android.permission.INTERNET" />',
        '<uses-permission android:name="android.permission.INTERNET" />\n'
        '    <uses-permission android:name="android.permission.CAMERA" />\n'
        '    <uses-feature android:name="android.hardware.camera" android:required="false" />',
        1,
    )
    _manifest.write_text(_mtext)
print("CAMERA permission applied")

# Background update download (FxmtUpdate plugin). Uses Android's own
# DownloadManager so the APK keeps downloading after the user leaves or
# closes the app, with a system notification, automatic resume/retry on
# connection loss, and persisted state the app reads on next open to show
# «التحديث جاهز للتثبيت». Installing stays manual (user tap only).
_java_dir = ROOT / "android/app/src/main/java/com/compsaan/fxmtglobal"
_java_dir.mkdir(parents=True, exist_ok=True)
(_java_dir / "FxmtUpdatePlugin.java").write_text('''package com.compsaan.fxmtglobal;

import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;

@CapacitorPlugin(name = "FxmtUpdate")
public class FxmtUpdatePlugin extends Plugin {
    private static final String PREFS = "fxmt_update_download";

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private DownloadManager dm() {
        return (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
    }

    private File targetFile(String fileName) {
        File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (dir == null) dir = getContext().getFilesDir();
        return new File(dir, fileName);
    }

    @PluginMethod
    public void start(PluginCall call) {
        String url = call.getString("url");
        String fileName = call.getString("fileName", "fxmt-update.apk");
        String version = call.getString("version", "");
        if (url == null || url.isEmpty()) { call.reject("missing url"); return; }
        // Reuse an in-flight download of the same version instead of
        // enqueueing a duplicate.
        JSObject current = statusObject();
        if (("running".equals(current.getString("state"))
                || "paused".equals(current.getString("state"))) &&
                version.equals(current.getString("version"))) {
            call.resolve(current);
            return;
        }
        File target = targetFile(fileName);
        if (target.exists()) target.delete();
        DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
        req.setTitle("FXMT Global");
        req.setDescription("جارٍ تنزيل التحديث v" + version);
        req.setMimeType("application/vnd.android.package-archive");
        req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
        req.setAllowedOverMetered(true);
        req.setAllowedOverRoaming(true);
        req.setAllowedNetworkTypes(DownloadManager.Request.NETWORK_WIFI
            | DownloadManager.Request.NETWORK_MOBILE);
        // Scoped-storage-safe destination (Uri.fromFile into the app
        // external dir can be refused/paused by DownloadManager).
        req.setDestinationInExternalFilesDir(getContext(),
            Environment.DIRECTORY_DOWNLOADS, fileName);
        long id = dm().enqueue(req);
        prefs().edit()
            .putLong("id", id)
            .putString("version", version)
            .putString("fileName", fileName)
            .putString("url", url)
            // commit, not apply: if the user closes/kills the app right
            // after starting, the download id must already be on disk
            // or the ready card can never find the finished APK.
            .commit();
        call.resolve(statusObject());
    }

    @PluginMethod
    public void openExternal(PluginCall call) {
        String url = call.getString("url");
        if (url == null) { call.reject("missing url"); return; }
        Uri uri = Uri.parse(url);
        boolean allowed = "https".equals(uri.getScheme())
            && "compsaan.github.io".equals(uri.getHost())
            && "/FXMTGlobal/download.html".equals(uri.getPath());
        if (!allowed) { call.reject("url not allowed"); return; }
        Intent intent = new Intent(Intent.ACTION_VIEW, uri);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("no browser available");
        }
    }

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(statusObject());
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        long id = prefs().getLong("id", -1);
        if (id >= 0) dm().remove(id);
        String fileName = prefs().getString("fileName", null);
        if (fileName != null) {
            File f = targetFile(fileName);
            if (f.exists()) f.delete();
        }
        prefs().edit().clear().apply();
        JSObject ret = new JSObject();
        ret.put("state", "none");
        call.resolve(ret);
    }

    private JSObject statusObject() {
        JSObject ret = new JSObject();
        SharedPreferences p = prefs();
        long id = p.getLong("id", -1);
        String version = p.getString("version", "");
        String fileName = p.getString("fileName", "");
        ret.put("version", version);
        ret.put("fileName", fileName);
        if (id < 0 || fileName.isEmpty()) { ret.put("state", "none"); return ret; }
        File target = targetFile(fileName);
        ret.put("path", target.getAbsolutePath());
        long fileSize = target.exists() ? target.length() : 0;
        ret.put("fileSize", fileSize);
        Cursor c = dm().query(new DownloadManager.Query().setFilterById(id));
        if (c == null || !c.moveToFirst()) {
            if (c != null) c.close();
            // DownloadManager forgot it (e.g. cleared): fall back to file.
            ret.put("state", fileSize > 1048576 ? "complete" : "none");
            addArchiveInfo(ret, target);
            return ret;
        }
        int status = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
        long done = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
        long total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
        int reason = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON));
        c.close();
        ret.put("bytes", done);
        ret.put("total", total);
        ret.put("reason", reason);
        switch (status) {
            case DownloadManager.STATUS_SUCCESSFUL:
                ret.put("state", "complete");
                break;
            case DownloadManager.STATUS_FAILED:
                ret.put("state", "failed");
                break;
            case DownloadManager.STATUS_PAUSED:
                ret.put("state", "paused");
                break;
            default:
                ret.put("state", "running");
        }
        addArchiveInfo(ret, target);
        return ret;
    }

    // Verify the finished file really is our APK and report its version,
    // so the UI never offers to install a truncated/error-page file.
    private void addArchiveInfo(JSObject ret, File target) {
        if (!"complete".equals(ret.getString("state")) || !target.exists()) return;
        try {
            PackageManager pm = getContext().getPackageManager();
            PackageInfo info = pm.getPackageArchiveInfo(target.getAbsolutePath(), 0);
            if (info != null) {
                ret.put("archiveVersion", info.versionName);
                ret.put("valid", "com.compsaan.fxmtglobal".equals(info.packageName));
            } else {
                ret.put("valid", false);
            }
        } catch (Exception e) {
            ret.put("valid", false);
        }
    }
}
''')

# App-lock relock signal (v2.5.36): JS cannot tell backgrounding from
# the device screen locking. This plugin persists a relock flag on
# ACTION_SCREEN_OFF (and on explicit exit / activity destroy), which
# the platform reads on return: background/switch-app returns keep the
# unlocked session, screen-lock or exit returns prompt exactly once.
(_java_dir / "FxmtScreenLockPlugin.java").write_text('''package com.compsaan.fxmtglobal;

import android.app.KeyguardManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "FxmtScreenLock")
public class FxmtScreenLockPlugin extends Plugin {

    private static final String PREFS = "fxmt_screen_lock";
    private static final String KEY_RELOCK = "relockPending";

    private BroadcastReceiver receiver;
    private boolean registered = false;

    public static void markRelockPending(Context context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_RELOCK, true).commit();
    }

    private boolean relockPending() {
        SharedPreferences prefs =
            getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return prefs.getBoolean(KEY_RELOCK, false);
    }

    @Override
    public void load() {
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) {
                    markRelockPending(context);
                    notifyListeners("relockPending", new JSObject());
                } else if (Intent.ACTION_USER_PRESENT.equals(intent.getAction())) {
                    notifyListeners("userPresent", new JSObject());
                }
            }
        };
        IntentFilter filter = new IntentFilter();
        filter.addAction(Intent.ACTION_SCREEN_OFF);
        filter.addAction(Intent.ACTION_USER_PRESENT);
        getContext().registerReceiver(receiver, filter);
        registered = true;
    }

    @Override
    protected void handleOnResume() {
        if (relockPending()) {
            notifyListeners("relockPending", new JSObject());
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (registered && receiver != null) {
            try { getContext().unregisterReceiver(receiver); } catch (Exception e) {}
            registered = false;
        }
    }

    @PluginMethod
    public void getState(PluginCall call) {
        KeyguardManager km = (KeyguardManager)
            getContext().getSystemService(Context.KEYGUARD_SERVICE);
        JSObject ret = new JSObject();
        ret.put("relockPending", relockPending());
        ret.put("deviceLocked", km != null && km.isDeviceLocked());
        ret.put("keyguardLocked", km != null && km.isKeyguardLocked());
        call.resolve(ret);
    }

    @PluginMethod
    public void clearRelock(PluginCall call) {
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_RELOCK, false).commit();
        call.resolve();
    }

    @PluginMethod
    public void markExited(PluginCall call) {
        markRelockPending(getContext());
        call.resolve();
    }
}

''')

print("FxmtScreenLock screen-off relock plugin applied")

(_java_dir / "MainActivity.java").write_text('''package com.compsaan.fxmtglobal;

import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(FxmtUpdatePlugin.class);
        registerPlugin(FxmtScreenLockPlugin.class);
        super.onCreate(savedInstanceState);
        WebView.setWebContentsDebuggingEnabled(false);
        getWindow().getDecorView().setBackgroundColor(Color.WHITE);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(Color.WHITE);
        }
    }

    @Override
    public void onDestroy() {
        if (!isChangingConfigurations()) {
            FxmtScreenLockPlugin.markRelockPending(this);
        }
        super.onDestroy();
    }
}
''')
print("FxmtUpdate background-download plugin applied")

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

# --- SocialLogin plugin dependency floor (v2.4.70) ---
# @capgo/capacitor-social-login 7.20.0 pulls androidx.browser:browser:1.9.0
# (Apple provider) whose AAR metadata requires compileSdk 36+ and
# AGP 8.9.1+. The Capacitor 7 template generates compileSdk 35 / AGP 8.7.2,
# so :app:checkDebugAarMetadata fails. Raise both in the generated project;
# targetSdk/minSdk stay unchanged.
_vars = ROOT / "android/variables.gradle"
if _vars.exists():
    _vt = _vars.read_text()
    _vt = re.sub(r"compileSdkVersion\s*=\s*\d+", "compileSdkVersion = 36", _vt)
    _vars.write_text(_vt)
_root_bg = ROOT / "android/build.gradle"
if _root_bg.exists():
    _rt = _root_bg.read_text()
    _rt = re.sub(r"com\.android\.tools\.build:gradle:[\d.]+",
                 "com.android.tools.build:gradle:8.9.1", _rt)
    _root_bg.write_text(_rt)
print("compileSdk 36 + AGP 8.9.1 applied for SocialLogin deps")

# --- androidx.browser version conflict (v2.4.70, build #223 diagnostic) ---
# SocialLogin wants browser:1.9.0 (Apple provider) while
# androidbrowserhelper:2.5.0 pins strictly 1.4.0 via consistent
# resolution, so :capgo-capacitor-social-login cannot resolve its
# compile classpath. Force one version across the generated project.
if _root_bg.exists():
    _rt = _root_bg.read_text()
    if "androidx.browser:browser:1.9.0" not in _rt:
        _rt += """

allprojects {
    configurations.all {
        resolutionStrategy {
            force 'androidx.browser:browser:1.9.0'
        }
    }
}
"""
        _root_bg.write_text(_rt)
print("androidx.browser forced to 1.9.0")
