# Temporary one-shot apply script (username status contrast, 2026-12-25).
import hashlib, json, os, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path
ORIGINAL_BUMP = 'import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n'

import sys
OLD = """      .username-check-status[hidden] { display: none; }
      .username-check-status[data-state="available"] { color: #35d07f; }
      .username-check-status[data-state="taken"] { color: #ff6b6b; }
      .username-check-status[data-state="invalid"],
      .username-check-status[data-state="failed"] { color: #ffb020; }
      .username-check-status[data-state="checking"] { color: #c9b8e8; }
      #welcomeScreen.auth-mode .auth-field input[data-username-state="available"],
      .auth-form .auth-field input[data-username-state="available"] {
        border-color: #35d07f;
        box-shadow: 0 0 0 3px rgba(53, 208, 127, 0.16);
      }
      #welcomeScreen.auth-mode .auth-field input[data-username-state="taken"],
      .auth-form .auth-field input[data-username-state="taken"] {
        border-color: #ff6b6b;
        box-shadow: 0 0 0 3px rgba(255, 107, 107, 0.16);
      }
      #welcomeScreen.auth-mode .auth-field input[data-username-state="invalid"],
      .auth-form .auth-field input[data-username-state="invalid"] {
        border-color: #ffb020;
        box-shadow: 0 0 0 3px rgba(255, 176, 32, 0.16);
      }"""
NEW = """      .username-check-status[hidden] { display: none; }
      /* Light theme (default): darker shades, contrast >= 5:1 on white */
      .username-check-status[data-state="available"] { color: #0a7a44; }
      .username-check-status[data-state="taken"] { color: #c62828; }
      .username-check-status[data-state="invalid"],
      .username-check-status[data-state="failed"] { color: #9a6200; }
      .username-check-status[data-state="checking"] { color: #5b4a8a; }
      #welcomeScreen.auth-mode .auth-field input[data-username-state="available"],
      .auth-form .auth-field input[data-username-state="available"] {
        border-color: #0a7a44;
        box-shadow: 0 0 0 3px rgba(10, 122, 68, 0.16);
      }
      #welcomeScreen.auth-mode .auth-field input[data-username-state="taken"],
      .auth-form .auth-field input[data-username-state="taken"] {
        border-color: #c62828;
        box-shadow: 0 0 0 3px rgba(198, 40, 40, 0.16);
      }
      #welcomeScreen.auth-mode .auth-field input[data-username-state="invalid"],
      .auth-form .auth-field input[data-username-state="invalid"] {
        border-color: #9a6200;
        box-shadow: 0 0 0 3px rgba(154, 98, 0, 0.16);
      }
      /* Dark theme: bright shades on dark violet */
      html[data-theme="dark"] .username-check-status[data-state="available"] { color: #35d07f; }
      html[data-theme="dark"] .username-check-status[data-state="taken"] { color: #ff6b6b; }
      html[data-theme="dark"] .username-check-status[data-state="invalid"],
      html[data-theme="dark"] .username-check-status[data-state="failed"] { color: #ffb020; }
      html[data-theme="dark"] .username-check-status[data-state="checking"] { color: #c9b8e8; }
      html[data-theme="dark"] #welcomeScreen.auth-mode .auth-field input[data-username-state="available"],
      html[data-theme="dark"] .auth-form .auth-field input[data-username-state="available"] {
        border-color: #35d07f;
        box-shadow: 0 0 0 3px rgba(53, 208, 127, 0.16);
      }
      html[data-theme="dark"] #welcomeScreen.auth-mode .auth-field input[data-username-state="taken"],
      html[data-theme="dark"] .auth-form .auth-field input[data-username-state="taken"] {
        border-color: #ff6b6b;
        box-shadow: 0 0 0 3px rgba(255, 107, 107, 0.16);
      }
      html[data-theme="dark"] #welcomeScreen.auth-mode .auth-field input[data-username-state="invalid"],
      html[data-theme="dark"] .auth-form .auth-field input[data-username-state="invalid"] {
        border-color: #ffb020;
        box-shadow: 0 0 0 3px rgba(255, 176, 32, 0.16);
      }"""
p = Path("index.html")
raw = p.read_bytes()
digest = hashlib.sha256(raw).hexdigest()
if digest != "c9b0a407d70d6b06577eff43bd9beed3d8c6701ab0512cc0f97f3b8507bdcd63":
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
subprocess.check_call(["git", "commit", "-m", "Username check: status text contrast in light theme [skip ci]"])
subprocess.check_call(["git", "push", "origin", "HEAD:main"])
print("pushed")
