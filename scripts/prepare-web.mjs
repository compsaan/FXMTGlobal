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
  @keyframes fxmt-fade{from{opacity:0}to{opacity:1}}
  @keyframes fxmt-pop{0%{opacity:0;transform:translateY(26px) scale(.94)}60%{opacity:1;transform:translateY(-4px) scale(1.01)}100%{opacity:1;transform:translateY(0) scale(1)}}
  @keyframes fxmt-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
  @keyframes fxmt-ring{0%{box-shadow:0 0 0 0 rgba(183,92,255,.45)}100%{box-shadow:0 0 0 18px rgba(183,92,255,0)}}
  @keyframes fxmt-rise{from{opacity:0;transform:translateX(-50%) translateY(18px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
  @keyframes fxmt-dot{0%,100%{opacity:1}50%{opacity:.35}}
  #fxmt-exit-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(16px) scale(.96);background:linear-gradient(150deg,rgba(40,22,56,.94),rgba(17,9,30,.96));-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#fff;padding:12px 20px;border-radius:999px;border:1px solid rgba(199,110,255,.4);box-shadow:0 14px 36px rgba(0,0,0,.45),0 0 24px rgba(147,85,232,.25);font-size:14px;font-weight:600;z-index:2147483647;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s cubic-bezier(.2,.9,.3,1.2);direction:rtl;display:flex;align-items:center;gap:9px;white-space:nowrap;max-width:92vw}
  #fxmt-exit-toast.show{opacity:1;transform:translateX(-50%) translateY(0) scale(1)}
  #fxmt-exit-toast .tic{flex:none;width:20px;height:20px;border-radius:50%;background:linear-gradient(135deg,#299a74,#168b52);display:flex;align-items:center;justify-content:center}
  #fxmt-exit-toast .tic svg{width:12px;height:12px}
  #fxmt-update{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:22px;direction:rtl;background:radial-gradient(560px 380px at 85% -10%,rgba(183,92,255,.34),transparent 62%),radial-gradient(520px 360px at 8% 108%,rgba(230,91,233,.22),transparent 60%),rgba(8,5,17,.78);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);animation:fxmt-fade .3s ease both;transition:opacity .22s}
  #fxmt-update.closing{opacity:0}
  #fxmt-update .card{position:relative;overflow:hidden;width:100%;max-width:360px;text-align:center;color:#fff;padding:26px 22px 20px;border-radius:30px;background:linear-gradient(165deg,rgba(52,30,76,.88) 0%,rgba(28,17,42,.92) 52%,rgba(17,9,30,.96) 100%);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border:1px solid rgba(199,110,255,.38);box-shadow:0 34px 80px rgba(0,0,0,.6),0 0 54px rgba(147,85,232,.28),inset 0 1px 0 rgba(255,255,255,.14);animation:fxmt-pop .45s cubic-bezier(.2,.9,.3,1.15) both}
  #fxmt-update .card::before{content:"";position:absolute;top:0;right:0;left:0;height:4px;background:linear-gradient(90deg,#5e65e8,#9355e8,#e65be9,#f178dc)}
  #fxmt-update .card::after{content:"";position:absolute;top:-90px;left:50%;transform:translateX(-50%);width:260px;height:180px;background:radial-gradient(closest-side,rgba(199,110,255,.4),transparent);pointer-events:none}
  #fxmt-update .iconwrap{position:relative;z-index:1;width:70px;height:70px;margin:0 auto 12px;border-radius:26px;padding:2px;background:linear-gradient(140deg,#f178dc,#9355e8 55%,#5e65e8);animation:fxmt-float 3.2s ease-in-out infinite}
  #fxmt-update .iconwrap::after{content:"";position:absolute;inset:0;border-radius:26px;animation:fxmt-ring 1.8s ease-out infinite}
  #fxmt-update .iconwrap img{width:100%;height:100%;display:block;border-radius:24px;background:#11091e}
  #fxmt-update .badge{position:relative;z-index:1;display:inline-block;padding:5px 14px;border-radius:999px;font-size:12.5px;font-weight:800;letter-spacing:.2px;color:#fff;background:linear-gradient(120deg,rgba(230,91,233,.32),rgba(94,101,232,.32));border:1px solid rgba(241,120,220,.5)}
  #fxmt-update h2{position:relative;z-index:1;margin:10px 0 4px;font-size:24px;font-weight:900;line-height:1.25;background:linear-gradient(120deg,#fff 30%,#e9d5ff);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
  #fxmt-update .sub{position:relative;z-index:1;margin:0;font-size:14.5px;line-height:1.75;color:#c9b3dd}
  #fxmt-update .vers{position:relative;z-index:1;display:flex;align-items:stretch;gap:10px;margin:16px 0 2px}
  #fxmt-update .vbox{flex:1;padding:10px 8px;border-radius:18px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}
  #fxmt-update .vbox.new{background:linear-gradient(150deg,rgba(183,92,255,.2),rgba(94,101,232,.14));border:1px solid rgba(199,110,255,.55);box-shadow:0 8px 24px rgba(147,85,232,.25)}
  #fxmt-update .vbox small{display:block;font-size:11.5px;font-weight:700;color:#a98fc4;margin-bottom:4px}
  #fxmt-update .vbox.new small{color:#e3b8ff}
  #fxmt-update .vbox b{font-size:20px;font-weight:900;color:#d8cbe8;direction:ltr;display:inline-block}
  #fxmt-update .vbox.new b{background:linear-gradient(120deg,#f178dc,#c76eff,#8f9bff);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
  #fxmt-update .varrow{align-self:center;flex:none;width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#c76eff,#5e65e8);display:flex;align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(147,85,232,.45)}
  #fxmt-update .varrow svg{width:15px;height:15px}
  #fxmt-update .note{position:relative;z-index:1;margin:14px 0 0;font-size:12.5px;color:#9d86b8;line-height:1.7}
  #fxmt-update .row{position:relative;z-index:1;display:flex;gap:12px;margin-top:18px}
  #fxmt-update button{border:0;cursor:pointer;font-family:inherit;transition:transform .15s,box-shadow .15s,background .15s}
  #fxmt-update button:active{transform:scale(.96)}
  #fxmt-update .dl{flex:1.6;display:flex;align-items:center;justify-content:center;gap:9px;padding:13px;border-radius:17px;font-size:17px;font-weight:900;color:#fff;background:linear-gradient(125deg,#c76eff,#9355e8 58%,#5e65e8);box-shadow:0 14px 32px rgba(147,85,232,.5),inset 0 1px 0 rgba(255,255,255,.35)}
  #fxmt-update .dl svg{width:19px;height:19px}
  #fxmt-update .later{flex:1;padding:13px;border-radius:17px;font-size:16px;font-weight:700;color:#d8cbe8;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16)}
  #fxmt-ver-pill{position:fixed;left:50%;bottom:104px;transform:translateX(-50%);z-index:2147483646;direction:rtl;display:flex;align-items:center;gap:9px;padding:9px 10px 9px 18px;border-radius:999px;color:#fff;font-size:13px;font-weight:700;white-space:nowrap;max-width:94vw;background:linear-gradient(150deg,rgba(40,22,56,.9),rgba(17,9,30,.94));-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(199,110,255,.35);box-shadow:0 14px 34px rgba(0,0,0,.42),0 0 22px rgba(147,85,232,.18);animation:fxmt-rise .45s cubic-bezier(.2,.9,.3,1.15) both}
  #fxmt-ver-pill .ok{flex:none;width:21px;height:21px;border-radius:50%;background:linear-gradient(135deg,#299a74,#168b52);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(22,139,82,.45)}
  #fxmt-ver-pill .ok svg{width:12px;height:12px}
  #fxmt-ver-pill .dot{flex:none;width:9px;height:9px;border-radius:50%;background:#f178dc;box-shadow:0 0 10px #f178dc;animation:fxmt-dot 1.4s ease-in-out infinite}
  #fxmt-ver-pill .pv{color:#e3b8ff;direction:ltr}
  #fxmt-ver-pill button{border:0;cursor:pointer;font-family:inherit;color:#fff;font-size:13px;font-weight:900;padding:8px 18px;border-radius:999px;background:linear-gradient(125deg,#c76eff,#9355e8 58%,#5e65e8);box-shadow:0 8px 20px rgba(147,85,232,.5),inset 0 1px 0 rgba(255,255,255,.35);transition:transform .15s}
  #fxmt-ver-pill button:active{transform:scale(.94)}
  #fxmt-ver-pill{transition:opacity .35s,transform .35s}
  #fxmt-ver-pill.fxmt-hide{opacity:0;transform:translateX(-50%) translateY(16px);pointer-events:none}
  #fxmt-ver-pill .x{flex:none;width:24px;height:24px;padding:0;border-radius:50%;font-size:13px;font-weight:700;line-height:1;color:#c9b3dd;background:rgba(255,255,255,.08);box-shadow:none}
  html[data-assets-theme="light"] #fxmt-ver-pill .x{color:#7a639c;background:rgba(36,18,57,.07)}
  /* Light mode: platform sets html[data-assets-theme="light"] (absence = dark),
     so these overrides switch live with the platform theme toggle. */
  html[data-assets-theme="light"] #fxmt-update{background:radial-gradient(560px 380px at 85% -10%,rgba(183,92,255,.26),transparent 62%),radial-gradient(520px 360px at 8% 108%,rgba(241,120,220,.2),transparent 60%),rgba(240,244,255,.55)}
  html[data-assets-theme="light"] #fxmt-update .card{color:#241239;background:linear-gradient(165deg,rgba(255,255,255,.94) 0%,rgba(250,245,255,.92) 55%,rgba(243,234,255,.96) 100%);border:1px solid rgba(147,85,232,.32);box-shadow:0 34px 80px rgba(94,60,160,.28),0 0 54px rgba(183,92,255,.18),inset 0 1px 0 #fff}
  html[data-assets-theme="light"] #fxmt-update .card::after{background:radial-gradient(closest-side,rgba(199,110,255,.3),transparent)}
  html[data-assets-theme="light"] #fxmt-update .badge{color:#7c2d9e;background:linear-gradient(120deg,rgba(230,91,233,.16),rgba(94,101,232,.16));border:1px solid rgba(183,92,255,.45)}
  html[data-assets-theme="light"] #fxmt-update h2{background:linear-gradient(120deg,#2a1450 35%,#7c3aed);-webkit-background-clip:text;background-clip:text}
  html[data-assets-theme="light"] #fxmt-update .sub{color:#5b4a73}
  html[data-assets-theme="light"] #fxmt-update .vbox{background:rgba(36,18,57,.045);border:1px solid rgba(36,18,57,.09)}
  html[data-assets-theme="light"] #fxmt-update .vbox.new{background:linear-gradient(150deg,rgba(183,92,255,.16),rgba(94,101,232,.1));border:1px solid rgba(147,85,232,.5);box-shadow:0 8px 24px rgba(147,85,232,.18)}
  html[data-assets-theme="light"] #fxmt-update .vbox small{color:#8a76a8}
  html[data-assets-theme="light"] #fxmt-update .vbox.new small{color:#9355e8}
  html[data-assets-theme="light"] #fxmt-update .vbox b{color:#4c3a66}
  html[data-assets-theme="light"] #fxmt-update .note{color:#8a76a8}
  html[data-assets-theme="light"] #fxmt-update .later{color:#4c3a66;background:rgba(36,18,57,.05);border:1px solid rgba(36,18,57,.14)}
  html[data-assets-theme="light"] #fxmt-ver-pill{color:#241239;background:linear-gradient(150deg,rgba(255,255,255,.94),rgba(247,240,255,.94));border:1px solid rgba(147,85,232,.35);box-shadow:0 14px 34px rgba(94,60,160,.22),0 0 22px rgba(183,92,255,.14)}
  html[data-assets-theme="light"] #fxmt-ver-pill .pv{color:#9355e8}
  html[data-assets-theme="light"] #fxmt-exit-toast{color:#241239;background:linear-gradient(150deg,rgba(255,255,255,.95),rgba(247,240,255,.95));border:1px solid rgba(147,85,232,.38);box-shadow:0 14px 36px rgba(94,60,160,.24),0 0 24px rgba(183,92,255,.16)}

  #fxmt-dl{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:22px;direction:rtl;background:radial-gradient(560px 380px at 85% -10%,rgba(183,92,255,.34),transparent 62%),radial-gradient(520px 360px at 8% 108%,rgba(230,91,233,.22),transparent 60%),rgba(8,5,17,.82);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);animation:fxmt-fade .3s ease both;transition:opacity .22s}
  #fxmt-dl.closing{opacity:0}
  #fxmt-dl .card{position:relative;overflow:hidden;width:100%;max-width:400px;text-align:center;color:#fff;padding:36px 26px 26px;border-radius:30px;background:linear-gradient(165deg,rgba(52,30,76,.88) 0%,rgba(28,17,42,.92) 52%,rgba(17,9,30,.96) 100%);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border:1px solid rgba(199,110,255,.38);box-shadow:0 34px 80px rgba(0,0,0,.6),0 0 54px rgba(147,85,232,.28),inset 0 1px 0 rgba(255,255,255,.14);animation:fxmt-pop .45s cubic-bezier(.2,.9,.3,1.15) both}
  #fxmt-dl .card::before{content:"";position:absolute;top:0;right:0;left:0;height:4px;background:linear-gradient(90deg,#5e65e8,#9355e8,#e65be9,#f178dc)}
  #fxmt-dl .iconwrap{position:relative;width:92px;height:92px;margin:2px auto 16px;border-radius:26px;padding:2px;background:linear-gradient(140deg,#f178dc,#9355e8 55%,#5e65e8);animation:fxmt-float 3.2s ease-in-out infinite}
  #fxmt-dl .iconwrap::after{content:"";position:absolute;inset:0;border-radius:26px;animation:fxmt-ring 1.8s ease-out infinite}
  #fxmt-dl .iconwrap img{width:100%;height:100%;display:block;border-radius:24px;background:#11091e}
  #fxmt-dl h2{margin:6px 0 6px;font-size:26px;font-weight:900;line-height:1.3;background:linear-gradient(120deg,#fff 30%,#e9d5ff);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
  #fxmt-dl .sub{margin:0;font-size:14px;line-height:1.75;color:#c9b3dd}
  #fxmt-dl .bar{position:relative;height:14px;margin:26px 0 12px;border-radius:999px;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.12);overflow:hidden}
  #fxmt-dl .fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#5e65e8,#9355e8,#e65be9,#f178dc);background-size:200% 100%;box-shadow:0 0 18px rgba(199,110,255,.65);transition:width .25s ease;animation:fxmt-shine 1.6s linear infinite}
  @keyframes fxmt-shine{from{background-position:0% 0}to{background-position:200% 0}}
  #fxmt-dl .pct{font-size:34px;font-weight:900;direction:ltr;background:linear-gradient(120deg,#f178dc,#c76eff,#8f9bff);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
  #fxmt-dl .mb{font-size:13px;color:#a98fc4;direction:ltr;margin-top:2px}
  #fxmt-dl .row{display:flex;gap:12px;margin-top:24px}
  #fxmt-dl button{border:0;cursor:pointer;font-family:inherit;transition:transform .15s}
  #fxmt-dl button:active{transform:scale(.96)}
  #fxmt-dl .main{flex:1.6;display:flex;align-items:center;justify-content:center;gap:9px;padding:16px;border-radius:17px;font-size:17px;font-weight:900;color:#fff;background:linear-gradient(125deg,#c76eff,#9355e8 58%,#5e65e8);box-shadow:0 14px 32px rgba(147,85,232,.5),inset 0 1px 0 rgba(255,255,255,.35)}
  #fxmt-dl .ghost{flex:1;padding:16px;border-radius:17px;font-size:16px;font-weight:700;color:#d8cbe8;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16)}
  #fxmt-dl .alt{display:block;width:100%;margin-top:14px;padding:6px;font-size:13.5px;font-weight:700;color:#c9a6f5;background:none;text-decoration:underline}
  html[data-assets-theme="light"] #fxmt-dl{background:radial-gradient(560px 380px at 85% -10%,rgba(183,92,255,.26),transparent 62%),radial-gradient(520px 360px at 8% 108%,rgba(241,120,220,.2),transparent 60%),rgba(240,244,255,.6)}
  html[data-assets-theme="light"] #fxmt-dl .card{color:#241239;background:linear-gradient(165deg,rgba(255,255,255,.95) 0%,rgba(250,245,255,.93) 55%,rgba(243,234,255,.97) 100%);border:1px solid rgba(147,85,232,.32);box-shadow:0 34px 80px rgba(94,60,160,.28),0 0 54px rgba(183,92,255,.18),inset 0 1px 0 #fff}
  html[data-assets-theme="light"] #fxmt-dl h2{background:linear-gradient(120deg,#2a1450 35%,#7c3aed);-webkit-background-clip:text;background-clip:text}
  html[data-assets-theme="light"] #fxmt-dl .sub{color:#5b4a73}
  html[data-assets-theme="light"] #fxmt-dl .bar{background:rgba(36,18,57,.08);border:1px solid rgba(36,18,57,.1)}
  html[data-assets-theme="light"] #fxmt-dl .mb{color:#8a76a8}
  html[data-assets-theme="light"] #fxmt-dl .ghost{color:#4c3a66;background:rgba(36,18,57,.05);border:1px solid rgba(36,18,57,.14)}
  html[data-assets-theme="light"] #fxmt-dl .alt{color:#9355e8}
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
  // Stable URL (platform download button + older app versions).
  var APK = 'https://github.com/compsaan/FXMTGlobal/releases/download/android-latest/app-debug.apk';
  var RELEASE_BASE = 'https://github.com/compsaan/FXMTGlobal/releases/download/android-latest/';
  // Versioned filename, e.g. FXMT-Global-2.0.8.apk, so downloads of
  // different versions never look identical. The versioned asset is
  // published by the build workflow; until it exists for a release the
  // download falls back to the stable app-debug.apk URL.
  function apkFileName(version){ return 'FXMT-Global-' + version + '.apk'; }
  function versionedApkUrl(version, info){
    if (info && info.versionedApkUrl) return info.versionedApkUrl;
    return version ? RELEASE_BASE + apkFileName(version) : APK;
  }
  var latestInfo = null;
  function parts(v){ return String(v||'0').split('.').map(function(n){ return parseInt(n,10)||0; }); }
  function newer(a,b){ var x=parts(a),y=parts(b); for(var i=0;i<3;i++){ if(x[i]>y[i])return true; if(x[i]<y[i])return false; } return false; }
  function browserDownload(url){
    var target = url || APK;
    var Browser = Cap.Plugins && Cap.Plugins.Browser;
    if (Browser && Browser.open) Browser.open({ url: target });
    else window.open(target, '_system');
  }
  // In-app branded download: Filesystem.downloadFile streams the APK to
  // the app cache with progress events, then FileOpener fires an
  // ACTION_VIEW intent (FileProvider URI + APK MIME) so Android's own
  // package installer opens. Older app versions without these plugins
  // fall back to the browser download.
  var dlState = null;
  function fmtMb(n){ return (n / 1048576).toFixed(2) + ' MB'; }
  function closeDl(){
    var d = document.getElementById('fxmt-dl');
    if (!d) return;
    d.classList.add('closing');
    setTimeout(function(){ d.remove(); }, 230);
  }
  function installApk(path){
    var FO = Cap.Plugins && Cap.Plugins.FileOpener;
    if (!FO || !FO.open) return Promise.reject(new Error('no-file-opener'));
    return FO.open({ filePath: path, contentType: 'application/vnd.android.package-archive', openWithDefault: true });
  }
  function startDownload(remote, info){
    var FS = Cap.Plugins && Cap.Plugins.Filesystem;
    var FO = Cap.Plugins && Cap.Plugins.FileOpener;
    info = info || latestInfo;
    var versionedUrl = versionedApkUrl(remote, info);
    if (!FS || !FS.downloadFile || !FO || !FO.open) { browserDownload(versionedUrl); return; }
    var saveName = (info && info.apkFileName) || (remote ? apkFileName(remote) : 'fxmt-update.apk');
    var upd = document.getElementById('fxmt-update');
    if (upd) upd.remove();
    closeDl();
    var state = dlState = { cancelled: false, path: null, listener: null };
    var d = document.createElement('div'); d.id = 'fxmt-dl';
    d.innerHTML = '<div class="card">' +
      '<div class="iconwrap"><img src="fxmt-512.png" alt="FXMT Global"></div>' +
      '<h2 class="t">جارٍ تنزيل التحديث</h2>' +
      '<p class="sub">الإصدار الجديد <span dir="ltr">v' + (remote || '') + '</span> — لا تغلق التطبيق أثناء التنزيل.</p>' +
      '<div class="bar"><div class="fill"></div></div>' +
      '<div class="pct">0%</div><div class="mb">0.00 MB</div>' +
      '<div class="row"><button class="ghost cancel">إلغاء</button></div>' +
      '</div>';
    document.body.appendChild(d);
    var fill = d.querySelector('.fill'), pct = d.querySelector('.pct'),
        mb = d.querySelector('.mb'), title = d.querySelector('.t'),
        sub = d.querySelector('.sub'), row = d.querySelector('.row');
    function cleanupListener(){
      if (state.listener && state.listener.remove) state.listener.remove();
      state.listener = null;
    }
    d.querySelector('.cancel').onclick = function(){
      // downloadFile has no native cancel: hide now, and when the
      // transfer settles in the background delete the file instead of
      // opening the installer.
      state.cancelled = true;
      cleanupListener();
      closeDl();
      toast('تم إلغاء التنزيل');
    };
    function showDone(){
      title.textContent = 'اكتمل التنزيل';
      sub.innerHTML = 'اضغط «تثبيت الآن» لإكمال تحديث التطبيق.<br>إذا طلب الهاتف إذن تثبيت التطبيقات، اسمح لـ FXMT Global ثم ارجع واضغط تثبيت.';
      fill.style.width = '100%'; pct.textContent = '100%';
      row.innerHTML = '<button class="main install">تثبيت الآن</button><button class="ghost close">إغلاق</button>';
      row.querySelector('.close').onclick = closeDl;
      row.querySelector('.install').onclick = function(){
        installApk(state.path).catch(function(){ toast('تعذر فتح مثبّت الحزم، جرّب التنزيل عبر المتصفح'); });
      };
      // Open the system installer straight away; this screen stays
      // behind it so «تثبيت الآن» remains available if it is dismissed.
      installApk(state.path).catch(function(){});
    }
    function showError(){
      title.textContent = 'تعذر تنزيل التحديث';
      sub.textContent = 'حدث خطأ أثناء التنزيل، تحقق من اتصال الإنترنت وحاول مرة أخرى.';
      row.innerHTML = '<button class="main retry">إعادة المحاولة</button><button class="ghost close">إغلاق</button>';
      var alt = document.createElement('button');
      alt.className = 'alt'; alt.textContent = 'تنزيل عبر المتصفح';
      d.querySelector('.card').appendChild(alt);
      alt.onclick = function(){ closeDl(); browserDownload(APK); };
      row.querySelector('.close').onclick = closeDl;
      row.querySelector('.retry').onclick = function(){ startDownload(remote, info); };
    }
    var urls = versionedUrl !== APK ? [versionedUrl, APK] : [APK];
    function attempt(idx){
      var url = urls[idx];
      state.url = url;
      fill.style.width = '0%'; pct.textContent = '0%'; mb.textContent = '0.00 MB';
      FS.downloadFile({ url: url, path: saveName, directory: 'CACHE', progress: true })
        .then(function(res){
          state.path = (res && res.path) || null;
          if (state.cancelled) {
            cleanupListener();
            if (FS.deleteFile) FS.deleteFile({ path: saveName, directory: 'CACHE' }).catch(function(){});
            return;
          }
          if (!state.path) throw new Error('no-path');
          // A 404 for the versioned asset can land as a tiny HTML error
          // page instead of rejecting; verify the size before installing.
          var check = FS.stat ? FS.stat({ path: saveName, directory: 'CACHE' }) : Promise.resolve(null);
          return check.then(function(st){
            if (st && typeof st.size === 'number' && st.size < 1048576) throw new Error('too-small');
            cleanupListener();
            showDone();
          });
        })
        .catch(function(){
          if (state.cancelled) { cleanupListener(); return; }
          if (idx + 1 < urls.length) { attempt(idx + 1); return; }
          cleanupListener();
          showError();
        });
    }
    FS.addListener('progress', function(ev){
      if (state.cancelled || !ev) return;
      if (ev.url && state.url && ev.url !== state.url && ev.url.indexOf('FXMT-Global-') === -1 && ev.url.indexOf('app-debug.apk') === -1) return;
      var total = ev.contentLength || 0, done = ev.bytes || 0;
      if (total > 0) {
        var pc = Math.min(100, Math.round(done * 100 / total));
        fill.style.width = pc + '%'; pct.textContent = pc + '%';
        mb.textContent = fmtMb(done) + ' / ' + fmtMb(total);
      } else {
        mb.textContent = fmtMb(done);
      }
    }).then(function(handle){ state.listener = handle; }).catch(function(){});
    attempt(0);
  }
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>';
  function show(remote, info){
    if (document.getElementById('fxmt-update')) return;
    var d = document.createElement('div'); d.id='fxmt-update';
    d.innerHTML = '<div class="card">' +
      '<div class="iconwrap"><img src="fxmt-512.png" alt="FXMT Global"></div>' +
      '<span class="badge">✦ تحديث جديد متاح</span>' +
      '<h2>يوجد إصدار جديد</h2>' +
      '<p class="sub">نسخة أحدث من تطبيق FXMT Global بانتظارك،<br>حمّلها وثبّتها فوق النسخة الحالية مباشرة.</p>' +
      '<div class="vers">' +
        '<div class="vbox"><small>إصدارك الحالي</small><b>v' + CURRENT + '</b></div>' +
        '<div class="varrow"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></div>' +
        '<div class="vbox new"><small>الإصدار الجديد</small><b>v' + remote + '</b></div>' +
      '</div>' +
      '<p class="note">التحديث يدوي بالكامل، لن يتم أي شيء بدون ضغطك.</p>' +
      '<div class="row">' +
        '<button class="dl"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16"/></svg>تحديث الآن</button>' +
        '<button class="later">ذكّرني لاحقاً</button>' +
      '</div></div>';
    document.body.appendChild(d);
    d.querySelector('.later').onclick = function(){
      d.classList.add('closing');
      setTimeout(function(){ d.remove(); }, 230);
    };
    d.querySelector('.dl').onclick = function(){ startDownload(remote, info); };
  }
  var pillState = { shownUpToDate: false, dismissed: false, hideTimer: null, watcher: null };
  function homeActive(){
    var active = document.querySelector('[data-nav].active, [data-nav][aria-current="page"]');
    if (!active) return true;
    return active.getAttribute('data-nav') === 'Home';
  }
  function pillVisibility(p){
    // The pill belongs to the home/welcome screen only: never overlay
    // account, sync, or any other tab/screen.
    if (pillState.dismissed || !homeActive()) p.classList.add('fxmt-hide');
    else if (!pillState.autoHidden) p.classList.remove('fxmt-hide');
  }
  function statusPill(remote, info){
    var p = document.getElementById('fxmt-ver-pill');
    if (!p){ p = document.createElement('div'); p.id='fxmt-ver-pill'; document.body.appendChild(p); }
    if (!pillState.watcher) {
      pillState.watcher = setInterval(function(){
        var el = document.getElementById('fxmt-ver-pill');
        if (el) pillVisibility(el);
      }, 500);
    }
    if (remote && newer(remote, CURRENT)) {
      pillState.autoHidden = false;
      if (pillState.hideTimer) { clearTimeout(pillState.hideTimer); pillState.hideTimer = null; }
      p.style.padding = '';
      p.innerHTML = '<span class="dot"></span><span>يوجد تحديث جديد <span class="pv">v' + remote + '</span></span><button class="go">تحديث الآن</button><button class="x" aria-label="إغلاق">✕</button>';
      p.querySelector('.go').onclick = function(){ startDownload(remote, info); };
      p.querySelector('.x').onclick = function(){ pillState.dismissed = true; pillVisibility(p); };
      pillVisibility(p);
    } else {
      // Up to date: confirm briefly once per app open, then fade away
      // for good (manual checks answer with the toast instead).
      if (pillState.shownUpToDate) return;
      pillState.shownUpToDate = true;
      p.innerHTML = '<span class="ok">' + CHECK + '</span><span>إصدارك محدّث — أحدث إصدار <span class="pv">v' + CURRENT + '</span></span>';
      p.style.padding = '9px 18px';
      pillVisibility(p);
      pillState.hideTimer = setTimeout(function(){
        pillState.autoHidden = true;
        p.classList.add('fxmt-hide');
      }, 4000);
    }
  }
  function toast(msg){
    var t = document.getElementById('fxmt-exit-toast');
    if (!t){ t = document.createElement('div'); t.id='fxmt-exit-toast'; document.body.appendChild(t); }
    t.innerHTML = '<span class="tic">' + CHECK + '</span><span>' + msg + '</span>';
    t.classList.add('show');
    setTimeout(function(){ t.classList.remove('show'); }, 2600);
  }
  function checkUpdate(manual){
    return fetch('https://raw.githubusercontent.com/compsaan/FXMTGlobal/android-app/app-version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){
        if (j && j.version) { latestInfo = j; statusPill(j.version, j); }
        if (j && j.version && newer(j.version, CURRENT)) show(j.version, j);
        else if (manual) toast('أحدث إصدار مثبت (' + CURRENT + ')');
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
    if (!t){ t = document.createElement('div'); t.id='fxmt-exit-toast'; document.body.appendChild(t); }
    t.textContent='اضغط مرة أخرى للخروج';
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
