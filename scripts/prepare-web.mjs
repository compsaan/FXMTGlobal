// Copies the existing platform files into www/ for Capacitor.
// The platform itself stays at the repo root (GitHub Pages) unchanged;
// www/ is generated at build time and gitignored, so the large
// index.html is not duplicated in git.
import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const www = join(root, "www");
const files = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "fxmt-192.png",
  "fxmt-512.png",
  "platform-version.json",
];

await rm(www, { recursive: true, force: true });
await mkdir(www, { recursive: true });
for (const file of files) {
  await cp(join(root, file), join(www, file));
  console.log(`copied ${file}`);
}

// --- Android wrapper fixes (injected only into the app copy in www/) ---
// 1) Safe-area top padding so content never sits under the status bar.
// 2) Hardware back button: close open modal/drawer, else return to the
//    Home tab, else (at root) first press shows «اضغط مرة أخرى للخروج»
//    and a second press within 2s exits the app.
import { readFile, writeFile } from "node:fs/promises";
const indexPath = join(www, "index.html");
let html = await readFile(indexPath, "utf8");
const appVersion = JSON.parse(
  await readFile(join(root, "platform-version.json"), "utf8"),
).version;
const inject = `
<style id="fxmt-android-safe-area">
  body { padding-top: env(safe-area-inset-top, 0px); }
  #fxmt-exit-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(16px);background:rgba(17,9,30,.92);color:#fff;padding:10px 18px;border-radius:999px;font-size:14px;z-index:2147483647;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;direction:rtl}
  #fxmt-exit-toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
  #fxmt-update{position:fixed;left:16px;right:16px;bottom:96px;background:rgba(17,9,30,.96);color:#fff;border-radius:16px;padding:16px;z-index:2147483647;direction:rtl;text-align:right;box-shadow:0 8px 32px rgba(0,0,0,.35);font-size:15px}
  #fxmt-update b{font-size:17px}
  #fxmt-update .row{display:flex;gap:10px;margin-top:12px}
  #fxmt-update button{flex:1;border:0;border-radius:10px;padding:11px;font-size:15px;cursor:pointer}
  #fxmt-update .dl{background:#2f6bff;color:#fff;font-weight:700}
  #fxmt-update .later{background:rgba(255,255,255,.14);color:#fff}
</style>
<script id="fxmt-android-update">
(function(){
  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;
  var CURRENT = ${JSON.stringify(appVersion)};
  // The platform footer fetches main/platform-version.json, which lags the
  // app version; inside the app always show the real app version instead.
  function fixVersionLabel(){
    var el = document.getElementById('platformBuildVersionValue');
    if (el && el.textContent !== 'v' + CURRENT) el.textContent = 'v' + CURRENT;
  }
  document.addEventListener('DOMContentLoaded', fixVersionLabel);
  fixVersionLabel();
  setInterval(fixVersionLabel, 1000);
  try {
    new MutationObserver(fixVersionLabel).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  } catch (e) {}
  var APK = 'https://github.com/compsaan/FXMTGlobal/releases/download/android-latest/app-debug.apk';
  function parts(v){ return String(v||'0').split('.').map(function(n){ return parseInt(n,10)||0; }); }
  function newer(a,b){ var x=parts(a),y=parts(b); for(var i=0;i<3;i++){ if(x[i]>y[i])return true; if(x[i]<y[i])return false; } return false; }
  function show(remote){
    if (document.getElementById('fxmt-update')) return;
    var d = document.createElement('div'); d.id='fxmt-update';
    d.innerHTML = '<b>يوجد تحديث جديد</b><div>الإصدار ' + remote + ' متاح الآن. حمّل التحديث وثبّته فوق النسخة الحالية.</div>' +
      '<div class="row"><button class="dl">تحميل التحديث</button><button class="later">لاحقاً</button></div>';
    document.body.appendChild(d);
    d.querySelector('.later').onclick = function(){ d.remove(); };
    d.querySelector('.dl').onclick = function(){
      var Browser = Cap.Plugins && Cap.Plugins.Browser;
      if (Browser && Browser.open) Browser.open({ url: APK });
      else window.open(APK, '_system');
    };
  }
  function toast(msg){
    var t = document.getElementById('fxmt-exit-toast');
    if (!t){ t = document.createElement('div'); t.id='fxmt-exit-toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    setTimeout(function(){ t.classList.remove('show'); }, 2600);
  }
  function checkUpdate(manual){
    return fetch('https://raw.githubusercontent.com/compsaan/FXMTGlobal/android-app/app-version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){
        if (j && j.version && newer(j.version, CURRENT)) show(j.version);
        else if (manual) toast('أنت تستخدم أحدث إصدار (' + CURRENT + ')');
      })
      .catch(function(){ if (manual) toast('تعذر التحقق من التحديثات، تحقق من الاتصال'); });
  }
  checkUpdate(false);
  // Inside the app, download/install entry points must never open the
  // PWA install modal: intercept in capture phase and check for an
  // update instead (the bundled index.html predates Capacitor detection).
  document.addEventListener('click', function(e){
    var el = e.target && e.target.closest && e.target.closest("#downloadAppButton, [data-account-action='download']");
    if (!el) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    checkUpdate(true);
  }, true);
})();
</script>
<script id="fxmt-android-back">
(function(){
  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;
  var App = Cap.Plugins && Cap.Plugins.App;
  if (!App || !App.addListener) return;
  var lastRootPress = 0;
  function visible(el){ return el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden'; }
  function toast(){
    var t = document.getElementById('fxmt-exit-toast');
    if (!t){ t = document.createElement('div'); t.id='fxmt-exit-toast'; t.textContent='اضغط مرة أخرى للخروج'; document.body.appendChild(t); }
    t.classList.add('show');
    setTimeout(function(){ t.classList.remove('show'); }, 2000);
  }
  App.addListener('backButton', function(){
    var closers = document.querySelectorAll('[data-close], .modal-close, .drawer-close, [aria-label="إغلاق"], [aria-label="Close"]');
    for (var i = closers.length - 1; i >= 0; i--) {
      if (visible(closers[i])) { closers[i].click(); return; }
    }
    var home = document.querySelector('[data-nav="Home"]');
    var active = document.querySelector('[data-nav].active, [data-nav][aria-current="page"]');
    if (home && visible(home) && active && active !== home) { home.click(); return; }
    var now = Date.now();
    if (now - lastRootPress < 2000) { App.exitApp(); }
    else { lastRootPress = now; toast(); }
  });
})();
</script>
`;
html = html.includes("</body>") ? html.replace("</body>", inject + "</body>") : html + inject;
await writeFile(indexPath, html);
console.log("injected Android safe-area + back-button fixes into www/index.html");
