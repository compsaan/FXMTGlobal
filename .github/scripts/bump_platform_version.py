import os, json, subprocess
import pathlib

# Bell read-all fix (2026-12-28), applied to main index.html by CI.
# 1. Shadow/highlight on "read all": transparent, no shadow/outline/
#    tap-highlight/selection in every state.
# 2. Read state reverting to unread after a while:
#    - account sync merge truncated the read-keys list to the FIRST 100
#      (oldest), dropping the newest read keys on every cloud merge.
#    - the mark-all cutoff was not synced/backed up, and only applied
#      to server rows, so late-arriving older local rows flipped back.
#    - a failed markNotificationsRead request was never retried; now
#      every fetch re-sends ids the server still calls unread while
#      local state (read keys / cutoff) says read.
s = pathlib.Path('index.html').read_text(encoding='utf-8')

def rep(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:80])
    s = s.replace(old, new, 1)

# 1. CSS: kill shadow/highlight on read-all in all states.
rep(
    'html[data-assets-theme="light"] #notificationPopover .notification-read-all{color:#0147ff!important}',
    'html[data-assets-theme="light"] #notificationPopover .notification-read-all{color:#0147ff!important}\n'
    '  /* fxmt-bell-read-all-noshadow */\n'
    '  #notificationPopover .notification-read-all,#notificationPopover .notification-read-all:hover,#notificationPopover .notification-read-all:focus,#notificationPopover .notification-read-all:focus-visible,#notificationPopover .notification-read-all:active{background:transparent!important;border:0!important;box-shadow:none!important;text-shadow:none!important;outline:none!important;-webkit-tap-highlight-color:transparent!important;user-select:none!important;-webkit-user-select:none!important}\n'
    '  #notificationPopover .notification-read-all::selection{background:transparent!important}'
)

# 2a. Cutoff applies to every record, not only server rows.
rep(
    '        if (record?.source === "server") {\n'
    '          const cutoff = accountNotificationMarkAllCutoff(accountNotificationIdentity());',
    '        if (record) {\n'
    '          const cutoff = accountNotificationMarkAllCutoff(accountNotificationIdentity());'
)

# 2b. Self-heal: re-send server mark for rows local state calls read.
old_block = '''          const markAllCutoff = accountNotificationMarkAllCutoff(identity);
          if (markAllCutoff) {
            const preCutoff = accountNotificationServerRecords.filter((record) =>
              !record.read && new Date(record.createdAt).getTime() <= markAllCutoff);
            if (preCutoff.length) {
              preCutoff.forEach((record) => { record.read = true; });
              accountNotificationPersistReadKeys(preCutoff.map((record) =>
                accountNotificationRecordKey(record)));
              apiRequest({
                action: "markNotificationsRead",
                ids: preCutoff.map((record) => record.serverId)
              }).catch(() => {});
            }
          }'''
new_block = '''          /* fxmt-bell-read-all-persist: rows local state (read keys or
             the mark-all cutoff) calls read must stay read even if an
             earlier markNotificationsRead request failed; re-send their
             ids on every fetch until the server agrees. */
          const localReadIds = accountNotificationReadIds(identity);
          const needsServerMark = accountNotificationServerRecords.filter((record) =>
            !record.read && accountNotificationIsRead(record, localReadIds));
          if (needsServerMark.length) {
            needsServerMark.forEach((record) => { record.read = true; });
            accountNotificationPersistReadKeys(needsServerMark.map((record) =>
              accountNotificationRecordKey(record)));
            apiRequest({
              action: "markNotificationsRead",
              ids: needsServerMark.map((record) => record.serverId)
            }).catch(() => {});
          }'''
rep(old_block, new_block)

# 2c. Mark-all: persist cutoff into backup + account sync too.
rep(
    '''        const records = getAccountNotificationRecords();
        accountNotificationPersistReadKeys(records.flatMap((record) =>
          [accountNotificationRecordKey(record), record.dedupeLocalKey]));''',
    '''        const records = getAccountNotificationRecords();
        accountNotificationPersistReadKeys(records.flatMap((record) =>
          [accountNotificationRecordKey(record), record.dedupeLocalKey]));
        accountBrowserBackupWrite(identity);
        if (typeof pushAccountDataToServer === "function") pushAccountDataToServer();'''
)

# 2d. Blur after click so no focus highlight lingers.
rep(
    '''      notificationReadAll.addEventListener("click", () => {
        markAllAccountNotificationsRead();
      });''',
    '''      notificationReadAll.addEventListener("click", () => {
        markAllAccountNotificationsRead();
        notificationReadAll.blur();
      });'''
)

# 2e. Merge must keep the NEWEST read keys, not the oldest 100.
rep(
    'function accountBrowserMergeSimpleList(localRaw, backupRaw) {',
    'function accountBrowserMergeSimpleList(localRaw, backupRaw, keepLast) {'
)
rep(
    'return JSON.stringify(merged.slice(0, 100));',
    'return JSON.stringify(keepLast ? merged.slice(-300) : merged.slice(0, 100));'
)

# 2f. Cutoff key joins backup/sync live keys.
rep(
    'keys.push(`fxmt-account-notifications-read-v1:${normalized}`);',
    'keys.push(`fxmt-account-notifications-read-v1:${normalized}`);\n'
    '        keys.push(`fxmt-account-notifications-read-all-v1:${encodeURIComponent(normalized)}`);'
)

# 2g. Backup restore merge: read keys keep-last, cutoff max.
rep(
    '''              } else if (
                key.indexOf("fxmt-account-notification-events-v1:") === 0 ||
                key.indexOf("fxmt-account-notifications-read-v1:") === 0
              ) {
                nextRaw = accountBrowserMergeSimpleList(localRaw, savedRaw);''',
    '''              } else if (key.indexOf("fxmt-account-notifications-read-all-v1:") === 0) {
                nextRaw = String(Math.max(Number(localRaw) || 0, Number(savedRaw) || 0));
              } else if (
                key.indexOf("fxmt-account-notification-events-v1:") === 0 ||
                key.indexOf("fxmt-account-notifications-read-v1:") === 0
              ) {
                nextRaw = accountBrowserMergeSimpleList(localRaw, savedRaw,
                  key.indexOf("fxmt-account-notifications-read-v1:") === 0);'''
)

# 2h. Cloud apply merge: same rules.
rep(
    '''            } else if (
              key.indexOf("fxmt-account-notification-events-v1:") === 0 ||
              key.indexOf("fxmt-account-notifications-read-v1:") === 0
            ) {
              const merged = accountBrowserMergeSimpleList(localRaw, remoteRaw);''',
    '''            } else if (key.indexOf("fxmt-account-notifications-read-all-v1:") === 0) {
              const merged = String(Math.max(Number(localRaw) || 0, Number(remoteRaw) || 0));
              if (merged !== (localRaw || "")) {
                localStorage.setItem(key, merged);
                changed = true;
              }
              if (merged !== String(remoteRaw)) localDataNeedsUpload = true;
            } else if (
              key.indexOf("fxmt-account-notification-events-v1:") === 0 ||
              key.indexOf("fxmt-account-notifications-read-v1:") === 0
            ) {
              const merged = accountBrowserMergeSimpleList(localRaw, remoteRaw,
                key.indexOf("fxmt-account-notifications-read-v1:") === 0);'''
)

assert 'fxmt-bell-read-all-noshadow' in s
assert 'fxmt-bell-read-all-persist' in s
pathlib.Path('index.html').write_text(s, encoding='utf-8')
print('bell read-all patch applied')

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
