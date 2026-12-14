#!/usr/bin/env python3
"""Apply FXMT branding to the admin app's Capacitor-generated android/ project.

Run after `cap add android` inside admin/. Reuses the platform icon
(../fxmt-512.png) and the same fixed signing keystore as the main app
(../scripts/fxmt-signing.keystore.b64) so admin updates install over the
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

# Same fixed signing keystore as the main app (stable signature for updates).
ks_b64 = REPO / "scripts/fxmt-signing.keystore.b64"
ks = ROOT / "android/app/fxmt-signing.keystore"
ks.write_bytes(base64.b64decode(ks_b64.read_text()))
gtext = gradle.read_text()
if "fxmt-signing.keystore" not in gtext:
    signing = (
        "    signingConfigs {\n"
        "        fxmt {\n"
        "            storeFile file('fxmt-signing.keystore')\n"
        "            storePassword 'fxmtglobal'\n"
        "            keyAlias 'fxmt'\n"
        "            keyPassword 'fxmtglobal'\n"
        "        }\n"
        "    }\n"
    )
    gtext = gtext.replace("    buildTypes {", signing + "    buildTypes {", 1)
    gtext = re.sub(r"(buildTypes \{\s*\n)(\s*release \{)",
                   r"\1        debug {\n            signingConfig signingConfigs.fxmt\n        }\n\2", gtext, count=1)
    gtext = re.sub(r"(\n\s*release \{\n)", r"\1            signingConfig signingConfigs.fxmt\n", gtext, count=1)
    gradle.write_text(gtext)
print("fixed signing keystore applied")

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
