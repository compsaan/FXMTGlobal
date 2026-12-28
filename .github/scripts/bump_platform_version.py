import pathlib, hashlib, subprocess, json
from datetime import datetime, timezone
idx = pathlib.Path("index.html")
s = idx.read_text(encoding="utf-8")
assert hashlib.sha256(s.encode()).hexdigest() == "b00ed69cb30c94182c6881371e080faed54f97b024d2644aeeb85fdb9ed1e5d7", "index base mismatch"
old = '    const label = document.getElementById("platformBuildVersionLabel");\n    const value = document.getElementById("platformBuildVersionValue");\n    if (!label || !value) return;\n'
new = '    const label = document.getElementById("platformBuildVersionLabel");\n    const value = document.getElementById("platformBuildVersionValue");\n    if (!label || !value) return;\n    // Inside the installed app the displayed version is the INSTALLED\n    // build, pinned by the app injection. Never fetch the latest\n    // downloadable version here: it made the label rise to a new\n    // release before any update was installed.\n    try {\n      const cap = window.Capacitor;\n      if (cap && cap.isNativePlatform && cap.isNativePlatform()) {\n        try { localStorage.removeItem("fxmt-app-download-v1"); } catch (e) {}\n        return;\n      }\n    } catch (e) {}\n'
assert s.count(old) == 1
s = s.replace(old, new, 1)
assert hashlib.sha256(s.encode()).hexdigest() == "7d9f3fdf714718dd33ba61cb918f7f09d922a3e79de52aeb3a12ff5e4f6a3800", "index result mismatch"
idx.write_text(s, encoding="utf-8")
pathlib.Path(".github/scripts/bump_platform_version.py").write_text('import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n', encoding="utf-8")
vp = pathlib.Path("platform-version.json")
data = json.loads(vp.read_text(encoding="utf-8"))
major, minor, patch = (int(x) for x in data["version"].split("."))
data["version"] = f"{major}.{minor}.{patch + 1}"
data["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
vp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
subprocess.check_call(["git", "config", "user.name", "github-actions[bot]"])
subprocess.check_call(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"])
subprocess.check_call(["git", "add", "index.html", ".github/scripts/bump_platform_version.py", "platform-version.json"])
subprocess.check_call(["git", "commit", "-m", "Version label shows installed build only, updater retry [skip ci]"])
subprocess.check_call(["git", "push", "origin", "HEAD:main"])
print("published platform", data["version"])
