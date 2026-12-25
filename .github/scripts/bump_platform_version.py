# Temporary one-shot apply script (username no-spaces, 2026-12-25).
# Patches index.html, bumps platform version, restores the original
# bump script below, commits all three and pushes [skip ci].
import hashlib, json, os, re, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path

ORIGINAL_BUMP = '''import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path


version_path = Path("platform-version.json")
data = json.loads(version_path.read_text(encoding="utf-8"))

current = str(data.get("version", ""))
match = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)
if not match:
    raise SystemExit(f"Invalid platform version: {current!r}")

if data.get("initialized"):
    major, minor, patch = (int(part) for part in match.groups())
    data["version"] = f"{major}.{minor}.{patch + 1}"
else:
    # Keep the initial release at 1.0.0 when version tracking is first enabled.
    data["initialized"] = True

timestamp = os.environ.get("SOURCE_TIMESTAMP", "")
try:
    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)
except ValueError:
    updated_at = datetime.now(timezone.utc)

data["updatedAt"] = updated_at.strftime("%Y-%m-%d")
data["sourceCommit"] = os.environ.get("SOURCE_SHA", "")
version_path.write_text(
    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",
    encoding="utf-8",
)
'''

def sub(s, old, new, count, label):
    n = s.count(old)
    if n != count:
        sys.exit(f"ANCHOR FAIL {label}: expected {count}, found {n}")
    print("ok", label)
    return s.replace(old, new)

p = Path("index.html")
raw = p.read_bytes()
digest = hashlib.sha256(raw).hexdigest()
if digest != "606afde8012487f51577006e375c1eea2ada8661dac3c46951df28c31182a28f":
    sys.exit(f"index.html changed since patch was prepared: {digest}")
s = raw.decode("utf-8")
msgs = ["Username must not contain spaces.",
        "اسم المستخدم يجب ألا يحتوي على فراغات.",
        "Le nom d’utilisateur ne doit pas contenir d’espaces.",
        "El nombre de usuario no debe contener espacios.",
        "Der Benutzername darf keine Leerzeichen enthalten.",
        "Kullanıcı adı boşluk içeremez.",
        "O nome de usuário não pode conter espaços.",
        "Имя пользователя не должно содержать пробелов.",
        "用户名不能包含空格。",
        "ユーザー名にスペースは使えません。",
        "उपयोगकर्ता नाम में स्पेस नहीं होना चाहिए।"]
lines, out, idx = s.split("\n"), [], 0
for line in lines:
    out.append(line)
    if "usernameTaken:" in line:
        indent = line[:len(line) - len(line.lstrip())]
        out.append(f'{indent}usernameNoSpaces: "{msgs[idx]}",')
        idx += 1
if idx != 11:
    sys.exit(f"usernameTaken count {idx}")
s = "\n".join(out)
s = sub(s, 'if (["username_taken", "username_exists"].includes(code)) return t("usernameTaken");',
        'if (["username_taken", "username_exists"].includes(code)) return t("usernameTaken");\n'
        '        if (["invalid_username_spaces", "username_spaces"].includes(code)) return t("usernameNoSpaces");',
        1, "auth error map")
s = sub(s, """      async function sendRegisterVerificationCode() {
        const email = registerEmailInput.value.trim().toLowerCase();
        const username = String(registerForm.elements.username.value || "").trim().toLowerCase();""",
        """      async function sendRegisterVerificationCode() {
        const email = registerEmailInput.value.trim().toLowerCase();
        if (/\\s/.test(String(registerForm.elements.username.value || "").trim())) {
          reportAuthIssue(registerStatus, t("usernameNoSpaces"), [registerForm.elements.username]);
          return;
        }
        const username = String(registerForm.elements.username.value || "").trim().toLowerCase();""",
        1, "send code space check")
s = sub(s, """        if (fullName.length > 100) {
          reportAuthIssue(registerStatus, t("fullNameRule"), [registerForm.elements.fullName]);
          return;
        }""",
        """        if (/\\s/.test(String(formData.get("username") || "").trim())) {
          reportAuthIssue(registerStatus, t("usernameNoSpaces"), [registerForm.elements.username]);
          return;
        }
        if (fullName.length > 100) {
          reportAuthIssue(registerStatus, t("fullNameRule"), [registerForm.elements.fullName]);
          return;
        }""",
        1, "submit space check")
p.write_text(s, encoding="utf-8")
print("index bytes", len(s.encode()))

# bump platform version (same logic as original script)
version_path = Path("platform-version.json")
data = json.loads(version_path.read_text(encoding="utf-8"))
major, minor, patch = (int(x) for x in data["version"].split("."))
data["version"] = f"{major}.{minor}.{patch + 1}"
data["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
data["sourceCommit"] = os.environ.get("SOURCE_SHA", "")
version_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("platform version", data["version"])

Path(".github/scripts/bump_platform_version.py").write_text(ORIGINAL_BUMP, encoding="utf-8")

subprocess.check_call(["git", "config", "user.name", "github-actions[bot]"])
subprocess.check_call(["git", "config", "user.email",
                       "41898282+github-actions[bot]@users.noreply.github.com"])
subprocess.check_call(["git", "add", "index.html", "platform-version.json",
                       ".github/scripts/bump_platform_version.py"])
subprocess.check_call(["git", "commit", "-m",
                       "Username: reject spaces in registration, 11 languages [skip ci]"])
subprocess.check_call(["git", "push", "origin", "HEAD:main"])
print("pushed")
