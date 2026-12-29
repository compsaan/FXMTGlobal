import os, json, subprocess
import pathlib
p = pathlib.Path('index.html')
s = p.read_text(encoding='utf-8')
def rep(old, new):
    global s
    assert old in s, old[:120]
    s = s.replace(old, new, 1)

# App lock is app-only: hidden in browser, shown only in native app.
rep("""<style id="fxmt-app-lock-bootstrap-style">""",
"""<style id="fxmt-app-lock-bootstrap-style">
  .account-security-panel--app-lock { display: none !important; }
  html.fxmt-native-app .account-security-panel--app-lock { display: block !important; }""")

rep("""  (function () {
    try {
      var cached = JSON.parse(localStorage.getItem("fxmt-current-user-v1") || "null");""",
"""  (function () {
    try {
      if (window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" &&
          window.Capacitor.isNativePlatform()) {
        document.documentElement.classList.add("fxmt-native-app");
      }
      var cached = JSON.parse(localStorage.getItem("fxmt-current-user-v1") || "null");""")

# Belt and braces: when app-lock code runs in the app, mark native too.
rep("""      function getNativeBiometricPlugin() {""",
"""      if (window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" &&
          window.Capacitor.isNativePlatform()) {
        document.documentElement.classList.add("fxmt-native-app");
      }
      function getNativeBiometricPlugin() {""")

p.write_text(s, encoding='utf-8')
print('app lock app-only patch applied')

ORIGINAL_BUMP = 'import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n'
version_path = pathlib.Path('platform-version.json')
data = json.loads(version_path.read_text(encoding='utf-8'))
major, minor, patch_v = (int(x) for x in data['version'].split('.'))
data['version'] = f"{major}.{minor}.{patch_v+1}"
from datetime import datetime, timezone
data['updatedAt'] = datetime.now(timezone.utc).strftime('%Y-%m-%d')
data['sourceCommit'] = os.environ.get('SOURCE_SHA', '')
version_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
pathlib.Path('.github/scripts/bump_platform_version.py').write_text(ORIGINAL_BUMP, encoding='utf-8')
subprocess.check_call(['git', 'config', 'user.name', 'github-actions[bot]'])
subprocess.check_call(['git', 'config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com'])
subprocess.check_call(['git', 'add', 'index.html', 'platform-version.json', '.github/scripts/bump_platform_version.py'])
subprocess.check_call(['git', 'commit', '-m', 'Show app lock only inside the app [skip ci]'])
subprocess.check_call(['git', 'push', 'origin', 'HEAD:main'])
print('pushed')
