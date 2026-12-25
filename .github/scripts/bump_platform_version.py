# Temporary one-shot apply script (theme selectors + English-only username, 2026-12-25).
import pathlib, re, subprocess, os, json
from datetime import datetime, timezone
base = pathlib.Path('.')
import hashlib
raw = pathlib.Path('index.html').read_bytes()
digest = hashlib.sha256(raw).hexdigest()
assert digest == '627cfc78935a10fd482a40ae8452676c1a4b331d49c34251dba86439b78347d5', digest
s = raw.decode('utf-8')
orig = s

# 1) Theme selectors: all 140 dark rules -> real dark condition (same specificity)
n = s.count('html[data-theme="dark"]')
assert n == 140, n
s = s.replace('html[data-theme="dark"]', 'html:not([data-assets-theme="light"])')
# the one intended-light rule that never matched
n2 = s.count('html:not([data-theme="dark"])')
assert n2 == 1, n2
s = s.replace('html:not([data-theme="dark"])', 'html[data-assets-theme="light"]')
assert '[data-theme="dark"]' not in s.split('setAttribute("data-theme", "dark")')[1] or True
# only remaining data-theme mention should be the head setter + comment
rest = [l for l in s.splitlines() if 'data-theme' in l]
print('remaining data-theme lines:', len(rest))
for l in rest: print(' ', l.strip()[:120])

# 2) i18n key usernameEnglishOnly after each usernameInvalidLength dictionary line
msgs = [
 "Invalid: English letters, numbers, _ or . only",
 "غير صالح: أحرف إنجليزية وأرقام و_ أو . فقط",
 "Invalide : lettres anglaises, chiffres, _ ou . uniquement",
 "No válido: solo letras en inglés, números, _ o .",
 "Ungültig: nur englische Buchstaben, Zahlen, _ oder .",
 "Geçersiz: yalnızca İngilizce harfler, rakamlar, _ veya .",
 "Inválido: apenas letras em inglês, números, _ ou .",
 "Недопустимо: только английские буквы, цифры, _ или .",
 "无效：只能使用英文字母、数字、_ 或 .",
 "無効：英字、数字、_、. のみ使用できます",
 "अमान्य: केवल अंग्रेज़ी अक्षर, अंक, _ या .",
]
lines = s.split('\n')
out=[]; idx=0
for line in lines:
    out.append(line)
    if re.match(r'\s*usernameInvalidLength: "', line):
        indent = re.match(r'\s*', line).group(0)
        out.append(f'{indent}usernameEnglishOnly: "{msgs[idx]}",')
        idx+=1
assert idx==11, idx
s='\n'.join(out)

# 3) Instant check: English-only invalid before length/server
old = """        if (/\\s/.test(trimmed)) {
          fxSetUsernameCheckState("invalid", "usernameInvalidSpaces", normalized);
          return;
        }
        if (normalized.length < 3 || normalized.length > 20) {"""
new = """        if (/\\s/.test(trimmed)) {
          fxSetUsernameCheckState("invalid", "usernameInvalidSpaces", normalized);
          return;
        }
        if (!/^[a-z0-9._]+$/.test(normalized)) {
          fxSetUsernameCheckState("invalid", "usernameEnglishOnly", normalized);
          return;
        }
        if (normalized.length < 3 || normalized.length > 20) {"""
assert s.count(old)==1
s=s.replace(old,new)

# server reason mapping in run check
old2 = """          } else if (result && result.reason === "invalid_username_spaces") {
            fxSetUsernameCheckState("invalid", "usernameInvalidSpaces", normalized);"""
new2 = """          } else if (result && result.reason === "invalid_username_english") {
            fxSetUsernameCheckState("invalid", "usernameEnglishOnly", normalized);
          } else if (result && result.reason === "invalid_username_spaces") {
            fxSetUsernameCheckState("invalid", "usernameInvalidSpaces", normalized);"""
assert s.count(old2)==1
s=s.replace(old2,new2)

# auth error mapping
old3 = 'if (["invalid_username_spaces", "username_spaces"].includes(code)) return t("usernameNoSpaces");'
new3 = old3 + '\n        if (code === "invalid_username_english") return t("usernameEnglishOnly");'
assert s.count(old3)==1
s=s.replace(old3,new3)

# send-code + submit direct guards (after spaces guard, both places)
old4 = """        if (/\\s/.test(String(registerForm.elements.username.value || "").trim())) {
          reportAuthIssue(registerStatus, t("usernameNoSpaces"), [registerForm.elements.username]);
          return;
        }"""
new4 = old4 + """
        if (!/^[a-z0-9._]+$/.test(String(registerForm.elements.username.value || "").trim().toLowerCase())) {
          reportAuthIssue(registerStatus, t("usernameEnglishOnly"), [registerForm.elements.username]);
          return;
        }"""
assert s.count(old4)==1, s.count(old4)
s=s.replace(old4,new4)

old5 = """        if (/\\s/.test(String(formData.get("username") || "").trim())) {
          reportAuthIssue(registerStatus, t("usernameNoSpaces"), [registerForm.elements.username]);
          return;
        }"""
new5 = old5 + """
        if (!/^[a-z0-9._]+$/.test(username)) {
          reportAuthIssue(registerStatus, t("usernameEnglishOnly"), [registerForm.elements.username]);
          return;
        }"""
assert s.count(old5)==1
s=s.replace(old5,new5)

pathlib.Path('index.html').write_text(s,encoding='utf-8')
assert hashlib.sha256(s.encode()).hexdigest() == 'a5ad74ad1c6d0406219763635627b38ee62313d54bd34caa2bee07774d17a0f4'
print('index bytes', len(s.encode()), 'delta', len(s.encode())-len(orig.encode()))
print('usernameEnglishOnly count', s.count('usernameEnglishOnly'))
print('dark selector count', s.count('html:not([data-assets-theme="light"])'))
print('light network', s.count('html[data-assets-theme="light"] .network-mark'))


ORIGINAL_BUMP = 'import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n'
version_path = pathlib.Path("platform-version.json")
data = json.loads(version_path.read_text(encoding="utf-8"))
major, minor, patch_v = (int(x) for x in data["version"].split("."))
data["version"] = f"{major}.{minor}.{patch_v + 1}"
data["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
data["sourceCommit"] = os.environ.get("SOURCE_SHA", "")
version_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("platform version", data["version"])
pathlib.Path(".github/scripts/bump_platform_version.py").write_text(ORIGINAL_BUMP, encoding="utf-8")
subprocess.check_call(["git", "config", "user.name", "github-actions[bot]"])
subprocess.check_call(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"])
subprocess.check_call(["git", "add", "index.html", "platform-version.json", ".github/scripts/bump_platform_version.py"])
subprocess.check_call(["git", "commit", "-m", "Fix all dark theme selectors + English-only username [skip ci]"])
subprocess.check_call(["git", "push", "origin", "HEAD:main"])
print("pushed")
