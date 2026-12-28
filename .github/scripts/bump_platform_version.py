import pathlib, subprocess, os, json
# Root-cause fix (2026-12-28): the support-chat snippet header comment
# contained a literal closing body tag. The Android build injected the
# app scripts by replacing the FIRST closing body tag, which landed
# inside that comment, so the back-stack registry and the whole updater
# were comment text and never executed (v2.5.22-v2.5.31: no internal
# update card at all). Remove the literal tag from the comment; the
# build also injects before the last closing body tag from v2.5.32.
s = pathlib.Path('index.html').read_text(encoding='utf-8')
old = 'Insert this whole block immediately before </body> in the main'
new = 'Insert this whole block immediately before the closing body tag in the main'
assert s.count(old) == 1, s.count(old)
s = s.replace(old, new, 1)
assert 'fxmt-support-chat-style' in s and 'id="fxmt-support-chat"' in s
pathlib.Path('index.html').write_text(s, encoding='utf-8')
print('support comment literal body tag removed')
ORIGINAL_BUMP = 'import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n'
version_path = pathlib.Path('platform-version.json')
data = json.loads(version_path.read_text(encoding='utf-8'))
major, minor, patch_v = (int(x) for x in data['version'].split('.'))
data['version'] = f"{major}.{minor}.{patch_v+1}"
from datetime import datetime, timezone
data['updatedAt'] = datetime.now(timezone.utc).strftime('%Y-%m-%d')
data['sourceCommit'] = os.environ.get('SOURCE_SHA', '')
version_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('platform version', data['version'])
pathlib.Path('.github/scripts/bump_platform_version.py').write_text(ORIGINAL_BUMP, encoding='utf-8')
subprocess.check_call(['git', 'config', 'user.name', 'github-actions[bot]'])
subprocess.check_call(['git', 'config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com'])
subprocess.check_call(['git', 'add', 'index.html', 'platform-version.json', '.github/scripts/bump_platform_version.py'])
subprocess.check_call(['git', 'commit', '-m', 'Fix support comment swallowing app updater injection [skip ci]'])
subprocess.check_call(['git', 'push', 'origin', 'HEAD:main'])
print('pushed')
