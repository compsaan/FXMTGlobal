# Temporary one-shot apply script (username status theme selector fix, 2026-12-25).
# Root cause of pale light-mode text: data-theme="dark" is set unconditionally
# in <head>; real theme attribute is data-assets-theme (light only).
import hashlib, json, os, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path
ORIGINAL_BUMP = 'import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n'
OLD = '      /* Dark theme: bright shades on dark violet */\n      html[data-theme="dark"] .username-check-status[data-state="available"] { color: #35d07f; }\n      html[data-theme="dark"] .username-check-status[data-state="taken"] { color: #ff6b6b; }\n      html[data-theme="dark"] .username-check-status[data-state="invalid"],\n      html[data-theme="dark"] .username-check-status[data-state="failed"] { color: #ffb020; }\n      html[data-theme="dark"] .username-check-status[data-state="checking"] { color: #c9b8e8; }\n      html[data-theme="dark"] #welcomeScreen.auth-mode .auth-field input[data-username-state="available"],\n      html[data-theme="dark"] .auth-form .auth-field input[data-username-state="available"] {\n        border-color: #35d07f;\n        box-shadow: 0 0 0 3px rgba(53, 208, 127, 0.16);\n      }\n      html[data-theme="dark"] #welcomeScreen.auth-mode .auth-field input[data-username-state="taken"],\n      html[data-theme="dark"] .auth-form .auth-field input[data-username-state="taken"] {\n        border-color: #ff6b6b;\n        box-shadow: 0 0 0 3px rgba(255, 107, 107, 0.16);\n      }\n      html[data-theme="dark"] #welcomeScreen.auth-mode .auth-field input[data-username-state="invalid"],\n      html[data-theme="dark"] .auth-form .auth-field input[data-username-state="invalid"] {\n        border-color: #ffb020;\n        box-shadow: 0 0 0 3px rgba(255, 176, 32, 0.16);\n      }\n\n'
NEW = '      /* Dark theme (no data-assets-theme="light" on root): bright shades on dark violet.\n         NOTE: data-theme="dark" is set unconditionally in <head>; the real theme\n         attribute is data-assets-theme, present only in light mode. */\n      html:not([data-assets-theme="light"]) .username-check-status[data-state="available"] { color: #35d07f; }\n      html:not([data-assets-theme="light"]) .username-check-status[data-state="taken"] { color: #ff6b6b; }\n      html:not([data-assets-theme="light"]) .username-check-status[data-state="invalid"],\n      html:not([data-assets-theme="light"]) .username-check-status[data-state="failed"] { color: #ffb020; }\n      html:not([data-assets-theme="light"]) .username-check-status[data-state="checking"] { color: #c9b8e8; }\n      html:not([data-assets-theme="light"]) #welcomeScreen.auth-mode .auth-field input[data-username-state="available"],\n      html:not([data-assets-theme="light"]) .auth-form .auth-field input[data-username-state="available"] {\n        border-color: #35d07f;\n        box-shadow: 0 0 0 3px rgba(53, 208, 127, 0.16);\n      }\n      html:not([data-assets-theme="light"]) #welcomeScreen.auth-mode .auth-field input[data-username-state="taken"],\n      html:not([data-assets-theme="light"]) .auth-form .auth-field input[data-username-state="taken"] {\n        border-color: #ff6b6b;\n        box-shadow: 0 0 0 3px rgba(255, 107, 107, 0.16);\n      }\n      html:not([data-assets-theme="light"]) #welcomeScreen.auth-mode .auth-field input[data-username-state="invalid"],\n      html:not([data-assets-theme="light"]) .auth-form .auth-field input[data-username-state="invalid"] {\n        border-color: #ffb020;\n        box-shadow: 0 0 0 3px rgba(255, 176, 32, 0.16);\n      }\n\n'
p = Path("index.html")
raw = p.read_bytes()
digest = hashlib.sha256(raw).hexdigest()
if digest != "ab91e4e2e35485736ed4f395935a7b36771c4b2ebcf2e14e26f906f7781ad87a":
    sys.exit(f"index.html changed since patch was prepared: {digest}")
s = raw.decode("utf-8")
if s.count(OLD) != 1:
    sys.exit(f"CSS anchor count {s.count(OLD)}")
s = s.replace(OLD, NEW)
p.write_text(s, encoding="utf-8")
print("index bytes", len(s.encode()))
version_path = Path("platform-version.json")
data = json.loads(version_path.read_text(encoding="utf-8"))
major, minor, patch_v = (int(x) for x in data["version"].split("."))
data["version"] = f"{major}.{minor}.{patch_v + 1}"
data["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
data["sourceCommit"] = os.environ.get("SOURCE_SHA", "")
version_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("platform version", data["version"])
Path(".github/scripts/bump_platform_version.py").write_text(ORIGINAL_BUMP, encoding="utf-8")
subprocess.check_call(["git", "config", "user.name", "github-actions[bot]"])
subprocess.check_call(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"])
subprocess.check_call(["git", "add", "index.html", "platform-version.json", ".github/scripts/bump_platform_version.py"])
subprocess.check_call(["git", "commit", "-m", "Username check: fix theme selector for status colours [skip ci]"])
subprocess.check_call(["git", "push", "origin", "HEAD:main"])
print("pushed")
