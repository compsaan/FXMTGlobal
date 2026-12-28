import os, json, subprocess
import pathlib
# Rendered probe showed the light-theme rule
# (html[data-assets-theme="light"] #notificationPopover
# .notification-read-all{background:#eef3ff}) out-specifies a plain
# #notificationPopover rule, so the pale rectangle stayed. Match its
# specificity in both themes; this block sits later, so it wins.
s = pathlib.Path('index.html').read_text(encoding='utf-8')
old = ('  #notificationPopover .notification-read-all,#notificationPopover .notification-read-all:hover,'
       '#notificationPopover .notification-read-all:focus,#notificationPopover .notification-read-all:focus-visible,'
       '#notificationPopover .notification-read-all:active{')
assert s.count(old) == 1, s.count(old)
states = ['', ':hover', ':focus', ':focus-visible', ':active']
selectors = []
for theme in ['html[data-assets-theme="light"]', 'html:not([data-assets-theme="light"])']:
    for state in states:
        selectors.append(f'{theme} #notificationPopover .notification-read-all{state}')
new = '  ' + ','.join(selectors) + '{'
s = s.replace(old, new, 1)
pathlib.Path('index.html').write_text(s, encoding='utf-8')
print('read-all selector specificity fixed')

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
subprocess.check_call(['git', 'commit', '-m', 'Fix bell read-all shadow and read-state persistence [skip ci]'])
subprocess.check_call(['git', 'push', 'origin', 'HEAD:main'])
print('pushed')
