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
    '    <color name="colorAccent">#11091E</color>\n</resources>\n'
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
