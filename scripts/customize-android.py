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

# Signing disabled in this stale root copy (2026-12-24 transition).
# The old committed key was exposed and removed from HEAD. Real builds
# use admin/scripts/customize-admin.py with GitHub Secrets only.
raise SystemExit("stale root customize-android.py: signing disabled; use admin/ build")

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
