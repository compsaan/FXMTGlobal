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

for path in glob.glob(str(RES / "drawable*/splash.png")):
    with Image.open(path) as old:
        w, h = old.size
    img = Image.new("RGBA", (w, h), THEME)
    size = min(w, h) // 2
    img.paste(src.resize((size, size), Image.LANCZOS), ((w - size) // 2, (h - size) // 2))
    img.save(path)

# Quantize only splash screens; launcher icons stay full-quality PNGs.
for path in glob.glob(str(RES / "drawable*/splash.png")):
    Image.open(path).convert("RGBA").quantize(colors=256, method=Image.FASTOCTREE).save(path, optimize=True)

(RES / "values/colors.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
    '    <color name="colorPrimary">#11091E</color>\n'
    '    <color name="colorPrimaryDark">#11091E</color>\n'
    '    <color name="colorAccent">#11091E</color>\n</resources>\n'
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
        '        <item name="android:navigationBarColor">#11091E</item>',
    )
    styles.write_text(stext)
print("status bar / edge-to-edge opt-out applied")

# Fixed signing key for every build. CI debug keystores are random per
# runner, which makes Android refuse updates ("package conflicts with an
# existing package"). Signing debug+release with this committed keystore
# (scripts/fxmt-signing.keystore.b64) keeps the signature stable so users
# can install updates over the old app. This is a distribution key for
# direct APK installs, not Play Store release security.
import base64 as _b64
_ks_b64 = ROOT / "scripts/fxmt-signing.keystore.b64"
_ks = ROOT / "android/app/fxmt-signing.keystore"
_ks.write_bytes(_b64.b64decode(_ks_b64.read_text()))
_gtext = gradle.read_text()
if "fxmt-signing.keystore" not in _gtext:
    _signing = (
        "    signingConfigs {\n"
        "        fxmt {\n"
        "            storeFile file('fxmt-signing.keystore')\n"
        "            storePassword 'fxmtglobal'\n"
        "            keyAlias 'fxmt'\n"
        "            keyPassword 'fxmtglobal'\n"
        "        }\n"
        "    }\n"
    )
    _gtext = _gtext.replace("    buildTypes {", _signing + "    buildTypes {", 1)
    # release block exists in the Capacitor template; add debug block too.
    _gtext = re.sub(r"(buildTypes \{\s*\n)(\s*release \{)",
                    r"\1        debug {\n            signingConfig signingConfigs.fxmt\n        }\n\2", _gtext, count=1)
    _gtext = re.sub(r"(\n\s*release \{\n)", r"\1            signingConfig signingConfigs.fxmt\n", _gtext, count=1)
    gradle.write_text(_gtext)
print("fixed signing keystore applied")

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
