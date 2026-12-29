import os, json, subprocess
import pathlib
p = pathlib.Path('index.html')
s = p.read_text(encoding='utf-8')
def rep(old, new, count=1):
    global s
    assert s.count(old) >= count, old[:120]
    s = s.replace(old, new, count)

# 1) unavailable wording: device lock, not HTTPS browser (11 languages)
texts = [
 ("Requires HTTPS and a browser that supports device authentication.",
  "Set a fingerprint or device screen lock first, then enable app lock."),
 ("تتطلب الميزة HTTPS ومتصفحًا يدعم المصادقة بالجهاز.",
  "فعّل بصمة أو رمز قفل للجهاز أولاً، ثم فعّل قفل التطبيق."),
 ("Nécessite HTTPS et un navigateur prenant en charge l'authentification de l'appareil.",
  "Définissez d'abord une empreinte ou un verrouillage d'écran, puis activez le verrouillage."),
 ("Requiere HTTPS y un navegador compatible con la autenticación del dispositivo.",
  "Configura primero una huella o un bloqueo de pantalla y luego activa el bloqueo."),
 ("Erfordert HTTPS und einen Browser, der Geräteauthentifizierung unterstützt.",
  "Richten Sie zuerst einen Fingerabdruck oder eine Bildschirmsperre ein und aktivieren Sie dann die App-Sperre."),
 ("HTTPS ve cihaz kimlik doğrulamasını destekleyen bir tarayıcı gerektirir.",
  "Önce parmak izi veya ekran kilidi ayarlayın, ardından uygulama kilidini etkinleştirin."),
 ("Requer HTTPS e um navegador compatível com a autenticação do dispositivo.",
  "Defina primeiro uma impressão digital ou bloqueio de ecrã e depois ative o bloqueio."),
 ("Требуются HTTPS и браузер с поддержкой аутентификации устройства.",
  "Сначала настройте отпечаток пальца или блокировку экрана, затем включите блокировку приложения."),
 ("需要 HTTPS 以及支持设备身份验证的浏览器。",
  "请先设置指纹或设备锁屏，然后启用应用锁。"),
 ("HTTPS接続と、端末認証に対応したブラウザが必要です。",
  "まず指紋または画面ロックを設定してから、アプリロックを有効にしてください。"),
 ("इसके लिए HTTPS और डिवाइस प्रमाणीकरण का समर्थन करने वाला ब्राउज़र आवश्यक है।",
  "पहले फ़िंगरप्रिंट या डिवाइस स्क्रीन लॉक सेट करें, फिर ऐप लॉक चालू करें।"),
]
for old, new in texts:
    rep(old, new)

# 2) native plugin helpers + support check
rep("""      async function isDeviceAppLockSupported() {
        if (!appLockPlatformSupportPromise) {
          appLockPlatformSupportPromise = (async () => {""",
"""      function getNativeBiometricPlugin() {
        try {
          const cap = window.Capacitor;
          if (cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform() &&
              cap.Plugins && cap.Plugins.BiometricAuthNative) {
            return cap.Plugins.BiometricAuthNative;
          }
        } catch (error) {}
        return null;
      }

      async function requestNativeAppLockVerification() {
        const plugin = getNativeBiometricPlugin();
        if (!plugin) throw new Error("native-biometric-unavailable");
        await plugin.internalAuthenticate({
          reason: t("appLockDescription"),
          cancelTitle: t("appLockCancel"),
          allowDeviceCredential: true,
          androidTitle: t("appLockTitle"),
          androidSubtitle: t("appLockDescription"),
          androidConfirmationRequired: false
        });
      }

      async function verifyDeviceAppLock() {
        if (getNativeBiometricPlugin()) {
          await requestNativeAppLockVerification();
        } else if (getDeviceAppLockCredentialId()) {
          await requestDeviceAppLockVerification();
        } else {
          await createDeviceAppLockCredential();
        }
      }

      async function isDeviceAppLockSupported() {
        if (!appLockPlatformSupportPromise) {
          appLockPlatformSupportPromise = (async () => {
            const nativePlugin = getNativeBiometricPlugin();
            if (nativePlugin) {
              try {
                const result = await nativePlugin.checkBiometry();
                return Boolean(result && (result.isAvailable || result.deviceIsSecure));
              } catch (error) { return false; }
            }""")

# cancel label key in en + ar dictionaries (other languages fall back via t())
rep('appLockUnavailable: "Set a fingerprint',
    'appLockCancel: "Cancel",\n        appLockUnavailable: "Set a fingerprint')
rep('appLockUnavailable: "فعّل بصمة',
    'appLockCancel: "إلغاء",\n           appLockUnavailable: "فعّل بصمة')

# 3) enable/disable/unlock all use verifyDeviceAppLock (native first)
old_block = """          if (getDeviceAppLockCredentialId()) {
            await requestDeviceAppLockVerification();
          } else {
            await createDeviceAppLockCredential();
          }"""
assert s.count(old_block) == 3, s.count(old_block)
s = s.replace(old_block, "          await verifyDeviceAppLock();")

# 4) overlay error wording generic
rep('? "تعذّر استدعاء مصادقة الجهاز. افتح التطبيق من عنوان HTTPS في متصفح يدعم قفل الجهاز، ثم المس الشاشة لإعادة المحاولة."',
    '? "تعذّر التحقق بالبصمة أو رمز الجهاز. المس الشاشة لإعادة المحاولة."')
rep(': "Device authentication could not start. Open FXMT from an HTTPS address in a browser that supports device authentication, then tap the screen to retry.";',
    ': "Fingerprint or device-code verification could not start. Tap the screen to retry.";')

# 5) grace period so returning from the native prompt does not relock at once
rep("      let appLockSessionCredentialId = \"\";",
    "      let appLockSessionCredentialId = \"\";\n      let appLockLastUnlockAt = 0;")
rep("""      function clearDeviceAppLockOverlay() {""",
    """      function clearDeviceAppLockOverlay() {
        appLockLastUnlockAt = Date.now();""")
rep('if (document.visibilityState === "visible" && !appLockPromptActive && isDeviceAppLockEnabled()) {',
    'if (document.visibilityState === "visible" && !appLockPromptActive && Date.now() - appLockLastUnlockAt > 1500 && isDeviceAppLockEnabled()) {')

p.write_text(s, encoding='utf-8')
print('app lock native patch applied')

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
subprocess.check_call(['git', 'commit', '-m', 'Enable native biometric/PIN app lock [skip ci]'])
subprocess.check_call(['git', 'push', 'origin', 'HEAD:main'])
print('pushed')
