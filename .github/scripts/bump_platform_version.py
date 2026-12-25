# Temporary one-shot apply script (instant username check, 2026-12-25).
# Patches index.html, bumps platform version, restores original bump
# script, commits all three and pushes [skip ci].
import hashlib, json, os, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path
ORIGINAL_BUMP = 'import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n'
import sys

def sub(s, old, new, count, label):
    n = s.count(old)
    if n != count:
        sys.exit(f"ANCHOR FAIL {label}: expected {count}, found {n}")
    print("ok", label)
    return s.replace(old, new)

MSGS = [
    # en, ar, fr, es, de, tr, pt, ru, zh, ja, hi
    ("Checking…", "Username is available", "That username is already taken",
     "Invalid: spaces are not allowed", "Username must be 3–20 characters",
     "Could not check availability. Try again."),
    ("جارٍ التحقق", "اسم المستخدم متاح", "اسم المستخدم مستخدم مسبقاً",
     "غير صالح: لا يسمح بالفراغات", "اسم المستخدم يجب أن يكون 3–20 حرفاً",
     "تعذر التحقق من التوفر. حاول مرة أخرى."),
    ("Vérification…", "Ce nom d’utilisateur est disponible", "Ce nom d’utilisateur est déjà utilisé",
     "Invalide : les espaces ne sont pas autorisés", "Le nom d’utilisateur doit contenir 3 à 20 caractères",
     "Impossible de vérifier la disponibilité. Réessayez."),
    ("Comprobando…", "El nombre de usuario está disponible", "Ese nombre de usuario ya está en uso",
     "No válido: no se permiten espacios", "El nombre de usuario debe tener de 3 a 20 caracteres",
     "No se pudo comprobar la disponibilidad. Inténtalo de nuevo."),
    ("Wird geprüft…", "Der Benutzername ist verfügbar", "Dieser Benutzername ist bereits vergeben",
     "Ungültig: Leerzeichen sind nicht erlaubt", "Der Benutzername muss 3–20 Zeichen lang sein",
     "Verfügbarkeit konnte nicht geprüft werden. Bitte erneut versuchen."),
    ("Kontrol ediliyor…", "Kullanıcı adı kullanılabilir", "Bu kullanıcı adı zaten kullanılıyor",
     "Geçersiz: boşluk kullanılamaz", "Kullanıcı adı 3–20 karakter olmalıdır",
     "Kullanılabilirlik kontrol edilemedi. Tekrar deneyin."),
    ("A verificar…", "O nome de usuário está disponível", "Esse nome de usuário já está em uso",
     "Inválido: espaços não são permitidos", "O nome de usuário deve ter de 3 a 20 caracteres",
     "Não foi possível verificar a disponibilidade. Tente novamente."),
    ("Проверка…", "Имя пользователя доступно", "Это имя пользователя уже занято",
     "Недопустимо: пробелы запрещены", "Имя пользователя должно содержать от 3 до 20 символов",
     "Не удалось проверить доступность. Попробуйте ещё раз."),
    ("正在检查…", "该用户名可用", "该用户名已被使用",
     "无效：不能包含空格", "用户名必须为 3–20 个字符",
     "无法检查是否可用，请重试。"),
    ("確認中…", "このユーザー名は使用できます", "このユーザー名はすでに使用されています",
     "無効：スペースは使用できません", "ユーザー名は3～20文字にしてください",
     "空き状況を確認できませんでした。もう一度お試しください。"),
    ("जांच हो रही है…", "उपयोगकर्ता नाम उपलब्ध है", "यह उपयोगकर्ता नाम पहले से उपयोग में है",
     "अमान्य: स्पेस की अनुमति नहीं है", "उपयोगकर्ता नाम 3–20 अक्षरों का होना चाहिए",
     "उपलब्धता की जांच नहीं हो सकी। फिर से प्रयास करें।"),
]
KEYS = ["usernameChecking", "usernameAvailable", "usernameTakenShort",
        "usernameInvalidSpaces", "usernameInvalidLength", "usernameCheckFailed"]

def patch(s):
    # 1) i18n keys after usernameNoSpaces in each of the 11 dictionaries
    lines, out, idx = s.split("\n"), [], 0
    for line in lines:
        out.append(line)
        if "usernameNoSpaces:" in line:
            indent = line[:len(line) - len(line.lstrip())]
            for key, val in zip(KEYS, MSGS[idx]):
                out.append(f'{indent}{key}: "{val}",')
            idx += 1
    if idx != 11:
        sys.exit(f"usernameNoSpaces count {idx}")
    s = "\n".join(out)
    print("ok i18n x11")

    # 2) status element under the username input
    s = sub(s,
        '                 <input id="registerUsername" name="username" type="text" dir="ltr" placeholder="مثال: user_2026" data-i18n-placeholder="usernamePlaceholder" autocomplete="username" minlength="3" maxlength="20" required />\n              </div>',
        '                 <input id="registerUsername" name="username" type="text" dir="ltr" placeholder="مثال: user_2026" data-i18n-placeholder="usernamePlaceholder" autocomplete="username" minlength="3" maxlength="20" required aria-describedby="registerUsernameStatus" />\n'
        '                 <div class="username-check-status" id="registerUsernameStatus" role="status" aria-live="polite" hidden></div>\n'
        '              </div>',
        1, "status element")

    # 3) CSS states (preview colours), high specificity so auth-mode focus does not mask them
    s = sub(s,
        """      .auth-form .terms-row input[aria-invalid="true"] {
        outline: 2px solid #ff9aa5;
        outline-offset: 2px;
      }""",
        """      .auth-form .terms-row input[aria-invalid="true"] {
        outline: 2px solid #ff9aa5;
        outline-offset: 2px;
      }

      .username-check-status {
        min-height: 16px;
        margin-top: -2px;
        font-size: 11px;
        font-weight: 600;
        line-height: 1.5;
        text-align: start;
      }
      .username-check-status[hidden] { display: none; }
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
      }""",
        1, "css states")

    # 4) instant-check logic hooked into the existing username input listener
    s = sub(s,
        """          registerSendCodeButton.textContent = t("sendVerificationCode");
          setAuthStatus(registerStatus, t("codeIdentityChanged"));
        }
      });""",
        """          registerSendCodeButton.textContent = t("sendVerificationCode");
          setAuthStatus(registerStatus, t("codeIdentityChanged"));
        }
        fxScheduleUsernameCheck();
      });

      /* Instant username availability (approved preview): checking /
         available / taken / invalid under the field while typing,
         before sending the code or creating the account. */
      const fxUsernameStatusEl = document.getElementById("registerUsernameStatus");
      let fxUsernameCheckTimer = null;
      let fxUsernameCheckSeq = 0;
      let fxUsernameCheckController = null;
      let fxUsernameCheckState = "";
      let fxUsernameCheckKey = "";
      let fxUsernameCheckedName = "";
      function fxSetUsernameCheckState(state, key, name) {
        fxUsernameCheckState = state || "";
        fxUsernameCheckKey = key || "";
        fxUsernameCheckedName = name || "";
        const input = registerForm.elements.username;
        if (!fxUsernameStatusEl || !input) return;
        if (!state) {
          fxUsernameStatusEl.hidden = true;
          fxUsernameStatusEl.textContent = "";
          fxUsernameStatusEl.removeAttribute("data-state");
          input.removeAttribute("data-username-state");
          return;
        }
        fxUsernameStatusEl.hidden = false;
        fxUsernameStatusEl.dataset.state = state;
        fxUsernameStatusEl.textContent = key ? t(key) : "";
        input.dataset.usernameState = state;
        if (state === "taken" || state === "invalid") {
          input.setAttribute("aria-invalid", "true");
        } else {
          input.removeAttribute("aria-invalid");
        }
      }
      window.addEventListener("fxmt-language-change", () => {
        if (fxUsernameCheckState && fxUsernameCheckKey) {
          fxSetUsernameCheckState(fxUsernameCheckState, fxUsernameCheckKey, fxUsernameCheckedName);
        }
      });
      function fxScheduleUsernameCheck() {
        const raw = String(registerForm.elements.username.value || "");
        const trimmed = raw.trim();
        const normalized = trimmed.toLowerCase();
        fxUsernameCheckSeq += 1;
        if (fxUsernameCheckTimer) window.clearTimeout(fxUsernameCheckTimer);
        if (!trimmed) { fxSetUsernameCheckState("", "", ""); return; }
        if (/\\s/.test(trimmed)) {
          fxSetUsernameCheckState("invalid", "usernameInvalidSpaces", normalized);
          return;
        }
        if (normalized.length < 3 || normalized.length > 20) {
          fxSetUsernameCheckState("invalid", "usernameInvalidLength", normalized);
          return;
        }
        fxSetUsernameCheckState("checking", "usernameChecking", normalized);
        const seq = fxUsernameCheckSeq;
        fxUsernameCheckTimer = window.setTimeout(() => fxRunUsernameCheck(normalized, seq), 450);
      }
      async function fxRunUsernameCheck(normalized, seq) {
        if (fxUsernameCheckController) {
          try { fxUsernameCheckController.abort(); } catch (e) {}
        }
        const controller = typeof AbortController === "function" ? new AbortController() : null;
        fxUsernameCheckController = controller;
        const timeoutId = controller
          ? window.setTimeout(() => { try { controller.abort(); } catch (e) {} }, 8000)
          : null;
        try {
          const res = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=UTF-8" },
            body: JSON.stringify({ action: "checkUsernameAvailability", username: normalized }),
            signal: controller ? controller.signal : undefined,
          });
          const result = await res.json();
          const current = String(registerForm.elements.username.value || "").trim().toLowerCase();
          if (seq !== fxUsernameCheckSeq || current !== normalized) return;
          if (result && result.available === true) {
            fxSetUsernameCheckState("available", "usernameAvailable", normalized);
          } else if (result && result.status === "taken") {
            fxSetUsernameCheckState("taken", "usernameTakenShort", normalized);
          } else if (result && result.reason === "invalid_username_spaces") {
            fxSetUsernameCheckState("invalid", "usernameInvalidSpaces", normalized);
          } else if (result && result.status === "invalid") {
            fxSetUsernameCheckState("invalid", "usernameInvalidLength", normalized);
          } else {
            fxSetUsernameCheckState("failed", "usernameCheckFailed", normalized);
          }
        } catch (error) {
          const current = String(registerForm.elements.username.value || "").trim().toLowerCase();
          if (seq !== fxUsernameCheckSeq || current !== normalized) return;
          fxSetUsernameCheckState("failed", "usernameCheckFailed", normalized);
        } finally {
          if (timeoutId) window.clearTimeout(timeoutId);
        }
      }
      registerForm.elements.username?.addEventListener("change", fxScheduleUsernameCheck);""",
        1, "instant check logic")

    # 5) block send-code / submit when the instant check already says taken/invalid
    s = sub(s,
        """        const username = String(registerForm.elements.username.value || "").trim().toLowerCase();
        setAuthStatus(registerStatus);
        if (!email || email.length > 254""",
        """        const username = String(registerForm.elements.username.value || "").trim().toLowerCase();
        if (fxUsernameCheckedName === username &&
            (fxUsernameCheckState === "taken" || fxUsernameCheckState === "invalid")) {
          reportAuthIssue(registerStatus, t(fxUsernameCheckKey), [registerForm.elements.username]);
          return;
        }
        setAuthStatus(registerStatus);
        if (!email || email.length > 254""",
        1, "send code guard")
    s = sub(s,
        """        if (/\\s/.test(String(formData.get("username") || "").trim())) {
          reportAuthIssue(registerStatus, t("usernameNoSpaces"), [registerForm.elements.username]);
          return;
        }
        if (fullName.length > 100) {""",
        """        if (/\\s/.test(String(formData.get("username") || "").trim())) {
          reportAuthIssue(registerStatus, t("usernameNoSpaces"), [registerForm.elements.username]);
          return;
        }
        if (fxUsernameCheckedName === username &&
            (fxUsernameCheckState === "taken" || fxUsernameCheckState === "invalid")) {
          reportAuthIssue(registerStatus, t(fxUsernameCheckKey), [registerForm.elements.username]);
          return;
        }
        if (fullName.length > 100) {""",
        1, "submit guard")
    return s

p = Path("index.html")
raw = p.read_bytes()
digest = hashlib.sha256(raw).hexdigest()
if digest != "d11fea93b80c8e2cf7e0f10220af964f6951428d51fa64826b0ec51c14fbeb58":
    sys.exit(f"index.html changed since patch was prepared: {digest}")
s = patch(raw.decode("utf-8"))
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
subprocess.check_call(["git", "commit", "-m", "Username: instant availability check, 11 languages [skip ci]"])
subprocess.check_call(["git", "push", "origin", "HEAD:main"])
print("pushed")
