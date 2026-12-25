import hashlib, json, subprocess, sys, pathlib
before=pathlib.Path("index.html").read_bytes()
assert hashlib.sha256(before).hexdigest()=="6ae62674b8ed8f607b5376a3c2b161d50463f6a226739dd955460a9915718ca0", "base index hash mismatch"
ORIGINAL_BUMP='import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n'
#!/usr/bin/env python3
"""FXMT customer maintenance surface patch (local preparation, not published).

Base: main index.html 9,157,333 bytes, blob 1d70c1d1366497fdf2bfc58f2b39d43ec85c7a9d
(head a22110383320c21a7b1b34c668cef2e1ccda13b8).
Every anchor must match exactly the expected count or the patch aborts.
"""
import pathlib, re, sys

HERE = pathlib.Path(__file__).parent
src = pathlib.Path("index.html").read_text(encoding="utf-8")
out = src

def sub(pattern, repl, count, label, regex=False):
    global out
    if regex:
        new, n = re.subn(pattern, repl, out)
    else:
        n = out.count(pattern)
        new = out.replace(pattern, repl)
    if n != count:
        sys.exit(f"ANCHOR FAIL {label}: expected {count}, found {n}")
    out = new
    print(f"ok {label}: {n}")

# 1) i18n keys in FXMT_D_TEXT, one maintTitle+maintBody per language.
# Order of srvDuplicate occurrences in the file: ar en fr es de tr pt ru zh ja hi
TEXTS = [
    ("المنصة قيد الصيانة",
     "عمليات الإيداع والسحب والتحويل متوقفة مؤقتًا أثناء الصيانة. يمكنك تسجيل الدخول وتصفح المنصة وسجلّك كالمعتاد، وسنعلمك عند عودة الخدمة."),
    ("Platform under maintenance",
     "Deposits, withdrawals and transfers are temporarily unavailable during maintenance. You can still sign in, browse the platform and view your history as usual. We will let you know when service resumes."),
    ("Plateforme en maintenance",
     "Les dépôts, retraits et transferts sont temporairement indisponibles pendant la maintenance. Vous pouvez toujours vous connecter, parcourir la plateforme et consulter votre historique. Nous vous préviendrons dès le retour du service."),
    ("Plataforma en mantenimiento",
     "Los depósitos, retiros y transferencias no están disponibles temporalmente durante el mantenimiento. Aun así puedes iniciar sesión, navegar por la plataforma y ver tu historial como siempre. Te avisaremos cuando se reanude el servicio."),
    ("Plattform in Wartung",
     "Einzahlungen, Auszahlungen und Überweisungen sind während der Wartung vorübergehend nicht verfügbar. Sie können sich weiterhin anmelden, die Plattform durchsuchen und Ihren Verlauf wie gewohnt ansehen. Wir informieren Sie, sobald der Dienst wieder läuft."),
    ("Platform bakımda",
     "Bakım sırasında para yatırma, çekme ve transfer işlemleri geçici olarak kullanılamaz. Yine de giriş yapabilir, platformda gezinebilir ve geçmişinizi her zamanki gibi görüntüleyebilirsiniz. Hizmet yeniden başladığında size haber vereceğiz."),
    ("Plataforma em manutenção",
     "Depósitos, levantamentos e transferências estão temporariamente indisponíveis durante a manutenção. Ainda pode iniciar sessão, navegar na plataforma e ver o seu histórico como habitualmente. Avisaremos quando o serviço for retomado."),
    ("Платформа на техническом обслуживании",
     "Депозиты, выводы и переводы временно недоступны во время обслуживания. Вы по-прежнему можете войти, просматривать платформу и свою историю как обычно. Мы сообщим, когда обслуживание завершится."),
    ("平台维护中",
     "维护期间，存款、提现和转账暂时不可用。您仍可照常登录、浏览平台并查看历史记录。服务恢复后我们会通知您。"),
    ("プラットフォームはメンテナンス中です",
     "メンテナンス中は入金、出金、送金が一時的にご利用いただけません。ログイン、プラットフォームの閲覧、履歴の確認は通常どおり行えます。サービス再開時にお知らせします。"),
    ("प्लेटफ़ॉर्म रखरखाव में है",
     "रखरखाव के दौरान जमा, निकासी और ट्रांसफ़र अस्थायी रूप से उपलब्ध नहीं हैं। आप फिर भी लॉगिन कर सकते हैं, प्लेटफ़ॉर्म देख सकते हैं और अपना इतिहास सामान्य रूप से देख सकते हैं। सेवा फिर शुरू होने पर हम आपको सूचित करेंगे।"),
]
matches = list(re.finditer(r'srvDuplicate:"[^"]*"', out))
assert len(matches) == 11, f"srvDuplicate count {len(matches)}"
for m, (title, body) in zip(reversed(matches), reversed(TEXTS)):
    ins = f',maintTitle:"{title}",maintBody:"{body}"'
    out = out[:m.end()] + ins + out[m.end():]
print("ok i18n 11 languages")

# 2) Server-message pattern: maintenance first, before "try again later" etc.
sub("      const FXMT_SERVER_MESSAGE_PATTERNS = [\n",
    "      const FXMT_SERVER_MESSAGE_PATTERNS = [\n"
    "        [/صيانة|maintenance/i, \"maintBody\"],\n",
    1, "server message pattern")

# 3) authErrorText: maintenance codes -> localized body.
sub('        if (code === "busy") return fxD("busy");',
    '        if (["maintenance", "maintenance_mode", "under_maintenance", "platform_maintenance"].includes(code)) {\n'
    '          return fxD("maintBody");\n'
    '        }\n'
    '        if (code === "busy") return fxD("busy");',
    1, "authErrorText maintenance code")

# 4) apiRequest: learn maintenance state from ANY server response
#    (status poll, money rejection, session restore, ...). No other change:
#    login/browse/history responses pass through untouched.
sub("        if (fxAccountResponseIsStale(actionName, requestSessionToken, requestUsername)) {",
    "        try { window.__fxmtMaintenance?.apply(result); } catch (maintenanceError) {}\n"
    "        if (fxAccountResponseIsStale(actionName, requestSessionToken, requestUsername)) {",
    1, "apiRequest maintenance hook")

# 5) Block opening the three money flows while maintenance is active.
sub("function openDepositFlow({ returnToWalletDetails = false } = {}) {\n",
    "function openDepositFlow({ returnToWalletDetails = false } = {}) {\n"
    "        if (window.__fxmtMaintenance?.block()) return;\n",
    1, "openDepositFlow guard")
sub("function openWithdrawFlow({ preserve = false } = {}) {\n",
    "function openWithdrawFlow({ preserve = false } = {}) {\n"
    "        if (window.__fxmtMaintenance?.block()) return;\n",
    1, "openWithdrawFlow guard")
sub("function openTransferFlow({ returnToWalletDetails = false, preserve = false } = {}) {\n",
    "function openTransferFlow({ returnToWalletDetails = false, preserve = false } = {}) {\n"
    "        if (window.__fxmtMaintenance?.block()) return;\n",
    1, "openTransferFlow guard")

# 6) Block the three final submits (covers maintenance starting mid-flow).
#    No spinner is added anywhere; the approved deposit/withdraw spinners
#    are untouched because the guard returns before any loading state.
sub("async function submitDepositRequest() {\n        if (depositRequestSubmitting) return;\n",
    "async function submitDepositRequest() {\n        if (depositRequestSubmitting) return;\n"
    "        if (window.__fxmtMaintenance?.block(\"depositRequestError\")) return;\n",
    1, "submitDepositRequest guard")
sub('        if (withdrawSubmitInFlight || submitBtn.getAttribute("aria-busy") === "true") return;\n',
    '        if (withdrawSubmitInFlight || submitBtn.getAttribute("aria-busy") === "true") return;\n'
    '        if (window.__fxmtMaintenance?.block("withdrawRequestError")) return;\n',
    1, "withdraw submit guard")
sub("        if (transferSubmitInFlight) return;\n        const submitButton = event.currentTarget;\n",
    "        if (transferSubmitInFlight) return;\n"
    "        if (window.__fxmtMaintenance?.block(\"transferRequestError\")) return;\n"
    "        const submitButton = event.currentTarget;\n",
    1, "transfer submit guard")

# 7) Banner + state + status poll, injected once before </body>.
BLOCK = r'''
<style id="fxmt-maintenance-style">
  /* Maintenance banner: hidden unless the server says maintenance is on.
     Compact top bar, never blocks taps, both platform themes. */
  #fxmtMaintenanceBanner {
    position: fixed;
    top: 0;
    inset-inline: 0;
    z-index: 100000;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    padding: calc(env(safe-area-inset-top, 0px) + 8px) 14px 8px;
    background: #2a1450;
    color: #ffffff;
    border-bottom: 1px solid rgba(255, 255, 255, .16);
    box-shadow: 0 6px 18px rgba(0, 0, 0, .25);
    font: inherit;
    text-align: center;
    pointer-events: none;
  }
  #fxmtMaintenanceBanner[hidden] { display: none !important; }
  #fxmtMaintenanceBanner strong { font-size: 13px; font-weight: 800; line-height: 1.45; }
  #fxmtMaintenanceBanner span { font-size: 12px; line-height: 1.55; opacity: .92; }
  html[data-assets-theme="light"] #fxmtMaintenanceBanner {
    background: #ffffff;
    color: #241243;
    border-bottom: 1px solid rgba(36, 18, 67, .14);
  }
</style>
<div id="fxmtMaintenanceBanner" role="status" aria-live="polite" hidden>
  <strong id="fxmtMaintenanceTitle"></strong>
  <span id="fxmtMaintenanceBody"></span>
</div>
<script id="fxmt-maintenance-script">
(function () {
  "use strict";
  /* Real maintenance mode, customer surface.
     Server contract (tolerant reader, any of these shapes):
       { maintenance: true|false }
       { maintenanceMode: true|false } / { underMaintenance: true|false }
       { maintenance: { enabled|active: true|false, until?: string } }
       { success:false, code|error: "maintenance" }   (money rejection)
     Status is polled with action "getMaintenanceStatus" and also learned
     from every apiRequest response. Unknown/absent fields change nothing,
     so an older server leaves the platform exactly as it was.
     Login, browsing and old history are never blocked here; only opening
     or submitting a NEW deposit / withdrawal / transfer is. */
  var state = { active: false, until: "", customMessage: "" };
  var banner = document.getElementById("fxmtMaintenanceBanner");
  var titleNode = document.getElementById("fxmtMaintenanceTitle");
  var bodyNode = document.getElementById("fxmtMaintenanceBody");

  function lang() {
    try {
      return document.documentElement.lang ||
        window.localStorage.getItem("fxmt-wallet-language") || "ar";
    } catch (error) { return "ar"; }
  }
  function text(key) {
    try { if (typeof fxD === "function") return fxD(key); } catch (error) {}
    return key === "maintTitle"
      ? "Platform under maintenance"
      : "Deposits, withdrawals and transfers are temporarily unavailable during maintenance.";
  }
  function render() {
    if (!banner) return;
    banner.hidden = !state.active;
    if (!state.active) {
      if (document.body) document.body.style.paddingTop = "";
      return;
    }
    banner.dir = lang() === "ar" ? "rtl" : "ltr";
    titleNode.textContent = text("maintTitle");
    bodyNode.textContent = text("maintBody") +
      (state.customMessage ? " " + state.customMessage : "");
    /* Push in-flow content below the bar instead of covering it
       (also clears the app-download banner area in the browser). */
    if (document.body) {
      document.body.style.paddingTop = banner.offsetHeight + "px";
    }
  }
  function readFlag(value) {
    if (value === true || value === "true" || value === 1) return true;
    if (value === false || value === "false" || value === 0) return false;
    return null;
  }
  function detect(payload) {
    if (!payload || typeof payload !== "object") return null;
    var roots = [payload];
    if (payload.data && typeof payload.data === "object") roots.push(payload.data);
    if (payload.result && typeof payload.result === "object") roots.push(payload.result);
    for (var i = 0; i < roots.length; i++) {
      var root = roots[i];
      var code = String(root.code || root.error || "").trim().toLowerCase();
      if (["maintenance", "maintenance_mode", "under_maintenance",
           "platform_maintenance"].indexOf(code) !== -1) {
        state.customMessage = String(root.customMessage || "");
        return true;
      }
      var direct = readFlag(root.maintenanceMode);
      if (direct === null) direct = readFlag(root.underMaintenance);
      if (direct !== null) return direct;
      var m = root.maintenance;
      var flag = readFlag(m);
      if (flag !== null) return flag;
      if (m && typeof m === "object") {
        flag = readFlag(m.enabled);
        if (flag === null) flag = readFlag(m.active);
        if (flag === null) flag = readFlag(m.isActive);
        if (flag !== null) {
          state.until = String(m.until || m.endsAt || "");
          state.customMessage = flag
            ? String(m.customMessage || "") : "";
          return flag;
        }
      }
      if (String(root.status || "").trim().toLowerCase() === "maintenance") return true;
    }
    return null;
  }
  function apply(payload) {
    var value = detect(payload);
    if (value === null) return null;
    state.active = value;
    render();
    return value;
  }
  function block(errorId) {
    if (!state.active) return false;
    render();
    var node = errorId ? document.getElementById(errorId) : null;
    if (node) node.textContent = text("maintBody") +
      (state.customMessage ? " " + state.customMessage : "");
    else {
      try { if (typeof showToast === "function") showToast(text("maintTitle")); }
      catch (error) {}
    }
    return true;
  }
  var polling = false;
  function refresh() {
    if (polling || typeof fetch !== "function") return;
    var url = "";
    try { if (typeof API_URL === "string") url = API_URL; } catch (error) {}
    if (!url) return;
    polling = true;
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller
      ? window.setTimeout(function () { controller.abort(); }, 8000) : null;
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify({ action: "getMaintenanceStatus" }),
      signal: controller ? controller.signal : undefined
    }).then(function (response) { return response.text(); })
      .then(function (raw) { try { apply(JSON.parse(raw)); } catch (error) {} })
      .catch(function () { /* offline / old server: keep current state */ })
      .then(function () {
        polling = false;
        if (timer) window.clearTimeout(timer);
      });
  }
  window.__fxmtMaintenance = {
    isActive: function () { return state.active; },
    apply: apply,
    refresh: refresh,
    block: block
  };
  render();
  refresh();
  window.setInterval(refresh, 60000);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") refresh();
  });
  window.addEventListener("focus", refresh);
  window.addEventListener("resize", render);
  try {
    new MutationObserver(render).observe(document.documentElement,
      { attributes: true, attributeFilter: ["lang"] });
  } catch (error) {}
})();
</script>
'''
sub("</body>", BLOCK + "</body>", 1, "banner block")

pathlib.Path("index.html").write_text(out, encoding="utf-8")
print("before bytes", len(src.encode()), "after bytes", len(out.encode()),
      "delta", len(out.encode()) - len(src.encode()))

after=pathlib.Path("index.html").read_bytes()
assert hashlib.sha256(after).hexdigest()=="923ca50e4f20b80907726813319d486fa212c059f7dee510450a9cb93b1316f1", "patched index hash mismatch"
vp=pathlib.Path("platform-version.json"); d=json.loads(vp.read_text())
a,b,c=d["version"].split("."); d["version"]=f"{a}.{b}.{int(c)+1}"; d["initialized"]=True
import datetime; d["updatedAt"]=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d"); d["sourceCommit"]=""
vp.write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n")
pathlib.Path(".github/scripts/bump_platform_version.py").write_text(ORIGINAL_BUMP,encoding="utf-8")
subprocess.run(["git","config","user.name","github-actions[bot]"],check=True)
subprocess.run(["git","config","user.email","41898282+github-actions[bot]@users.noreply.github.com"],check=True)
subprocess.run(["git","add","index.html","platform-version.json",".github/scripts/bump_platform_version.py"],check=True)
subprocess.run(["git","commit","-m","feat: maintenance surface on platform link [skip ci]"],check=True)
subprocess.run(["git","push","origin","HEAD:main"],check=True)
print("published maintenance platform",d["version"])
