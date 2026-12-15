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
let html = await readFile(indexPath, "utf8"); try{const r=await fetch("https://raw.githubusercontent.com/compsaan/FXMTGlobal/main/index.html"); if(r.ok){const m=await r.text(); if(m.length>1000000) html=m;}}catch(e){}
const appVersion = JSON.parse(
  await readFile(join(root, "package.json"), "utf8"),
).version;
const startupIcon = "data:image/png;base64," +
  (await readFile(join(root, "fxmt-192.png"))).toString("base64");
const startup = `
<div id="fxmt-startup" aria-hidden="true">
  <img src="${startupIcon}" alt="">
  <div class="fxmt-startup-name">FXMT Global</div>
  <div class="fxmt-startup-dots"><span></span><span></span><span></span></div>
</div>
<style id="fxmt-startup-style">
  #fxmt-startup{position:fixed;inset:0;z-index:2147483646;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:opacity .35s ease;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  #fxmt-startup.dark{background:#11091e}
  #fxmt-startup.hide{opacity:0;pointer-events:none}
  #fxmt-startup img{width:155px;height:auto;border:3px solid #0147ff;border-radius:24%}
  .fxmt-startup-name{margin-top:38px;font-size:27px;font-weight:700;color:#000}
  #fxmt-startup.dark .fxmt-startup-name{color:#fff}
  .fxmt-startup-dots{position:absolute;left:50%;bottom:15vh;transform:translateX(-50%);display:flex;gap:16px}
  .fxmt-startup-dots span{width:14px;height:14px;border-radius:50%;background:#0147ff;animation:fxmt-dot 1.1s ease-in-out infinite}
  .fxmt-startup-dots span:nth-child(2){animation-delay:.18s;background:#3b82f6}
  .fxmt-startup-dots span:nth-child(3){animation-delay:.36s;background:#93c5fd}
  #fxmt-startup.dark .fxmt-startup-dots span{background:#d946ef}
  #fxmt-startup.dark .fxmt-startup-dots span:nth-child(2){background:#c084fc}
  #fxmt-startup.dark .fxmt-startup-dots span:nth-child(3){background:#e9d5ff}
  @keyframes fxmt-startup-in{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
  @keyframes fxmt-dot{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}}
</style><style>#fxmtPushToggle[aria-pressed="true"] .assets-theme-switch{background:#0147ff!important}#fxmtPushToggle[aria-pressed="true"] .assets-theme-switch span{transform:translateX(-20px);background:#fff!important}#fxmtPushToggle[aria-pressed="false"] .assets-theme-switch{background:#cbd5e1!important}#fxmtPushToggle[aria-pressed="false"] .assets-theme-switch span{transform:none;background:#fff!important}html:not([data-assets-theme="light"]) #fxmtPushToggle[aria-pressed="false"] .assets-theme-switch{background:#4a3a5e!important}</style>
<script id="fxmt-startup-hide">
  (function(){
    var el = document.getElementById('fxmt-startup');
    try {
      var dark = document.documentElement.getAttribute('data-assets-theme') !== 'light' &&
        (document.documentElement.getAttribute('data-assets-theme') === 'dark' ||
         document.documentElement.getAttribute('data-theme') === 'dark' ||
         (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches &&
          document.documentElement.getAttribute('data-assets-theme') !== 'light'));
      if (el && dark && localStorage.getItem('fxmt-startup-theme') === 'dark') el.classList.add('dark');
      if (el && localStorage.getItem('fxmt-startup-theme') === 'dark') el.classList.add('dark');
    } catch (e) {}
    var started = Date.now();
    function hide(){
      if (!el) return;
      try {
        var _th = document.documentElement.getAttribute('data-assets-theme');
        if (_th === 'light' || _th === 'dark') localStorage.setItem('fxmt-startup-theme', _th);
      } catch (e) {}
      var wait = Math.max(0, 800 - (Date.now() - started));
      setTimeout(function(){
        el.classList.add('hide');
        setTimeout(function(){ el.remove(); }, 400);
      }, wait);
    }
    var iv=setInterval(function(){try{var u=localStorage.getItem('fxmt-current-user-v1');var w=document.body&&document.body.innerText.indexOf('إنشاء حساب')>-1;if(!u||!w){clearInterval(iv);hide()}}catch(e){clearInterval(iv);hide()}},300); setTimeout(function(){clearInterval(iv);hide()},10000);
  })();
</script>`;
const inject = `<style>#launchSplash{display:none!important}</style><script>try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('fxmt-theme-backup:')===0){var o=k.slice(19);if(!localStorage.getItem(o))localStorage.setItem(o,localStorage.getItem(k))}}}catch(e){}</script>
<style id="fxmt-android-safe-area">
  body { padding-top: env(safe-area-inset-top, 0px); }
  @keyframes fxmt-fade{from{opacity:0}to{opacity:1}}
  @keyframes fxmt-pop{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
  @keyframes fxmt-indet{0%{transform:translateX(110%)}100%{transform:translateX(-260%)}}
  /* Update modal + download card: strictly follow the platform theme.
     Dark (default) = platform dark palette (#11091e, violet/pink accent).
     Light (html[data-assets-theme="light"]) = platform light palette
     (white surfaces, #111 ink, #0147ff blue accent). No mixed washes:
     backdrop is a neutral dim + blur in both modes. */
  #fxmt-exit-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(12px);background:#241239;color:#fff;padding:10px 18px;border-radius:999px;border:1px solid rgba(218,139,255,.35);box-shadow:0 12px 30px rgba(0,0,0,.4);font-size:13.5px;font-weight:600;z-index:2147483647;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;direction:rtl;display:flex;align-items:center;gap:8px;white-space:nowrap;max-width:92vw}
  #fxmt-exit-toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
  #fxmt-exit-toast .tic{flex:none;width:18px;height:18px;border-radius:50%;background:#20b26c;display:flex;align-items:center;justify-content:center}
  #fxmt-exit-toast .tic svg{width:11px;height:11px}
  #fxmt-update,#fxmt-dl{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;background:rgba(5,2,12,.62);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:fxmt-fade .25s ease both;transition:opacity .2s}
  #fxmt-update.closing,#fxmt-dl.closing{opacity:0}
  #fxmt-update .card,#fxmt-dl .card{width:100%;max-width:300px;text-align:center;color:#fff7ff;padding:16px 14px 14px;border-radius:24px;background:#1d102f;border:1px solid rgba(218,139,255,.3);box-shadow:0 24px 56px rgba(0,0,0,.55);animation:fxmt-pop .35s cubic-bezier(.2,.9,.3,1.1) both}
  #fxmt-update .iconwrap,#fxmt-dl .iconwrap{width:46px;height:46px;margin:0 auto 6px;border-radius:16px;overflow:hidden;border:1px solid rgba(218,139,255,.35)}
  #fxmt-update .iconwrap img,#fxmt-dl .iconwrap img{width:100%;height:100%;display:block;background:#11091e}
  #fxmt-update .badge{display:inline-block;padding:3px 11px;border-radius:999px;font-size:11.5px;font-weight:800;color:#f178dc;background:rgba(241,120,220,.12);border:1px solid rgba(241,120,220,.4)}
  #fxmt-update h2,#fxmt-dl h2{margin:6px 0 2px;font-size:18px;font-weight:900;line-height:1.3;color:#fff7ff}
  #fxmt-update .sub,#fxmt-dl .sub{margin:0;font-size:12px;line-height:1.5;color:#c6aed8}
  #fxmt-update .vers{display:flex;align-items:stretch;gap:8px;margin:14px 0 2px}
  #fxmt-update .vbox{flex:1;padding:8px 6px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(218,139,255,.22)}
  #fxmt-update .vbox.new{background:rgba(183,92,255,.14);border:1px solid rgba(183,92,255,.55)}
  #fxmt-update .vbox small{display:block;font-size:11px;font-weight:700;color:#c6aed8;margin-bottom:2px}
  #fxmt-update .vbox.new small{color:#f178dc}
  #fxmt-update .vbox b{font-size:17px;font-weight:900;color:#e8dcf5;direction:ltr;display:inline-block}
  #fxmt-update .vbox.new b{color:#fff}
  #fxmt-update .varrow{align-self:center;flex:none;width:26px;height:26px;border-radius:50%;background:#b75cff;display:flex;align-items:center;justify-content:center}
  #fxmt-update .varrow svg{width:13px;height:13px}
  #fxmt-update .note{margin:10px 0 0;font-size:11.5px;color:#a98fc4;line-height:1.6}
  #fxmt-update .row,#fxmt-dl .row{display:flex;gap:10px;margin-top:16px}
  #fxmt-update button,#fxmt-dl button{border:0;cursor:pointer;font-family:inherit;transition:transform .15s}
  #fxmt-update button:active,#fxmt-dl button:active{transform:scale(.97)}
  #fxmt-update .dl,#fxmt-dl .main{flex:1.5;display:flex;align-items:center;justify-content:center;gap:7px;padding:11px;border-radius:14px;font-size:15px;font-weight:900;color:#fff;background:linear-gradient(125deg,#b75cff,#9355e8);box-shadow:0 10px 24px rgba(147,85,232,.4)}
  #fxmt-update .dl svg{width:16px;height:16px}
  #fxmt-update .later,#fxmt-dl .ghost{flex:1;padding:11px;border-radius:14px;font-size:14px;font-weight:700;color:#e8dcf5;background:rgba(255,255,255,.06);border:1px solid rgba(218,139,255,.28)}
  #fxmt-dl .bar{position:relative;height:8px;margin:12px 0 8px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden}
  #fxmt-dl .fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#9355e8,#f178dc);transition:width .25s ease}
  #fxmt-dl .bar.indet .fill{width:38%!important;animation:fxmt-indet 1.15s ease-in-out infinite}
  #fxmt-dl .pct{font-size:22px;font-weight:900;direction:ltr;color:#fff7ff;line-height:1.15}
  #fxmt-dl .mb{font-size:12px;color:#c6aed8;direction:ltr;margin-top:2px}
  #fxmt-dl .alt{display:block;width:100%;margin-top:12px;padding:5px;font-size:13px;font-weight:700;color:#f178dc;background:none;text-decoration:underline}
  /* Light mode: clean platform light palette, solid blue accent. */
  html[data-assets-theme="light"] #fxmt-update,html[data-assets-theme="light"] #fxmt-dl{background:rgba(15,23,42,.45)}
  html[data-assets-theme="light"] #fxmt-update .card,html[data-assets-theme="light"] #fxmt-dl .card{color:#111;background:#fff;border:1px solid #eceef0;box-shadow:0 24px 56px rgba(15,23,42,.22)}
  html[data-assets-theme="light"] #fxmt-update .iconwrap,html[data-assets-theme="light"] #fxmt-dl .iconwrap{border:1px solid #eceef0}
  html[data-assets-theme="light"] #fxmt-update .badge{color:#0147ff;background:#eef3ff;border:1px solid #c9d8ff}
  html[data-assets-theme="light"] #fxmt-update h2,html[data-assets-theme="light"] #fxmt-dl h2{color:#111}
  html[data-assets-theme="light"] #fxmt-update .sub,html[data-assets-theme="light"] #fxmt-dl .sub{color:#777}
  html[data-assets-theme="light"] #fxmt-update .vbox{background:#f2f4f3;border:1px solid #eceef0}
  html[data-assets-theme="light"] #fxmt-update .vbox.new{background:#eef3ff;border:1px solid #c9d8ff}
  html[data-assets-theme="light"] #fxmt-update .vbox small{color:#777}
  html[data-assets-theme="light"] #fxmt-update .vbox.new small{color:#0147ff}
  html[data-assets-theme="light"] #fxmt-update .vbox b{color:#444}
  html[data-assets-theme="light"] #fxmt-update .vbox.new b{color:#0147ff}
  html[data-assets-theme="light"] #fxmt-update .varrow{background:#0147ff}
  html[data-assets-theme="light"] #fxmt-update .note{color:#999}
  html[data-assets-theme="light"] #fxmt-update .dl,html[data-assets-theme="light"] #fxmt-dl .main{background:#0147ff;box-shadow:0 10px 24px rgba(1,71,255,.28)}
  html[data-assets-theme="light"] #fxmt-update .later,html[data-assets-theme="light"] #fxmt-dl .ghost{color:#333;background:#f2f4f3;border:1px solid #eceef0}
  html[data-assets-theme="light"] #fxmt-dl .bar{background:#eceef0}
  html[data-assets-theme="light"] #fxmt-dl .fill{background:#0147ff}
  html[data-assets-theme="light"] #fxmt-dl .pct{color:#111}
  html[data-assets-theme="light"] #fxmt-dl .mb{color:#777}
  html[data-assets-theme="light"] #fxmt-dl .alt{color:#0147ff}
  html[data-assets-theme="light"] #fxmt-exit-toast{color:#111;background:#fff;border:1px solid #eceef0;box-shadow:0 12px 30px rgba(15,23,42,.18)}

  /* Identity photo source chooser (camera / gallery), platform theme. */
  #fxmt-photo{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:flex-end;justify-content:center;padding:16px;direction:rtl;background:rgba(5,2,12,.62);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:fxmt-fade .25s ease both}
  #fxmt-photo .card{width:100%;max-width:360px;color:#fff7ff;padding:18px 16px 14px;border-radius:24px;background:#1d102f;border:1px solid rgba(218,139,255,.3);box-shadow:0 24px 56px rgba(0,0,0,.55);animation:fxmt-pop .35s cubic-bezier(.2,.9,.3,1.1) both}
  #fxmt-photo h2{margin:0 0 4px;font-size:18px;font-weight:900;color:#fff7ff}
  #fxmt-photo .sub{margin:0 0 14px;font-size:13px;line-height:1.7;color:#c6aed8}
  #fxmt-photo button{border:0;cursor:pointer;font-family:inherit;width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:13px;border-radius:14px;font-size:15px;font-weight:900;margin-top:10px}
  #fxmt-photo button:active{transform:scale(.97)}
  #fxmt-photo .cam{color:#fff;background:linear-gradient(125deg,#b75cff,#9355e8);box-shadow:0 10px 24px rgba(147,85,232,.4)}
  #fxmt-photo .gal{color:#e8dcf5;background:rgba(255,255,255,.06);border:1px solid rgba(218,139,255,.28)}
  #fxmt-photo .cancel{color:#c6aed8;background:none;font-size:14px;font-weight:700;padding:9px}
  html[data-assets-theme="light"] #fxmt-photo{background:rgba(15,23,42,.45)}
  html[data-assets-theme="light"] #fxmt-photo .card{color:#111;background:#fff;border:1px solid #eceef0;box-shadow:0 24px 56px rgba(15,23,42,.22)}
  html[data-assets-theme="light"] #fxmt-photo h2{color:#111}
  html[data-assets-theme="light"] #fxmt-photo .sub{color:#777}
  html[data-assets-theme="light"] #fxmt-photo .cam{background:#0147ff;box-shadow:0 10px 24px rgba(1,71,255,.28)}
  html[data-assets-theme="light"] #fxmt-photo .gal{color:#333;background:#f2f4f3;border:1px solid #eceef0}
  html[data-assets-theme="light"] #fxmt-photo .cancel{color:#777}

  /* Modernized identity-verification screen (app only, CSS only). */
  #identityVerificationLayer{padding:14px}
  #identityVerificationLayer .iv-dialog{border-radius:26px;padding:22px 18px;border:1px solid rgba(218,139,255,.28);background:linear-gradient(165deg,#241239,#180b2b 55%,#12071f);box-shadow:0 28px 70px rgba(0,0,0,.6)}
  #identityVerificationLayer .iv-header{gap:13px;padding-bottom:16px;border-bottom:1px solid rgba(218,139,255,.16)}
  #identityVerificationLayer .iv-mark{width:52px;height:52px;border-radius:17px;font-size:21px;color:#fff;background:linear-gradient(135deg,#b75cff,#f178dc);box-shadow:0 12px 26px rgba(183,92,255,.4)}
  #identityVerificationLayer h2{font-size:21px;font-weight:900;letter-spacing:-.2px}
  #identityVerificationLayer .iv-heading p{font-size:13px;line-height:1.75;color:#cdb4e2;background:none;border:0;padding:0;margin-top:5px}
  #identityVerificationLayer .iv-close{width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.07);border:1px solid rgba(218,139,255,.25);color:#e8dcf5}
  #identityVerificationLayer .iv-status{margin-top:16px;padding:14px 15px;border-radius:18px;background:rgba(183,92,255,.1);border:1px solid rgba(183,92,255,.35);display:flex;gap:12px;align-items:center}
  #identityVerificationLayer .iv-status-icon{width:42px;height:42px;flex:none;display:grid;place-items:center;border-radius:14px;font-size:18px;color:#fff;background:linear-gradient(135deg,#b75cff,#9355e8)}
  #identityVerificationLayer .iv-status strong{font-size:14.5px;font-weight:900}
  #identityVerificationLayer .iv-status span{font-size:12.5px;line-height:1.7;color:#cdb4e2}
  #identityVerificationLayer .iv-review-note{margin-top:12px;padding:13px 15px;border-radius:16px;background:rgba(241,120,220,.09);border:1px solid rgba(241,120,220,.35);font-size:13px;line-height:1.8}
  #identityVerificationLayer .iv-grid{gap:14px;margin-top:16px}
  #identityVerificationLayer .iv-field label{font-size:13px;font-weight:800;color:#e8dcf5;margin-bottom:7px;display:block}
  #identityVerificationLayer .iv-field input[type="text"],#identityVerificationLayer #ivFullName,#identityVerificationLayer #ivDocNumber{width:100%;min-height:52px;padding:12px 14px;border-radius:15px;font-size:15px;color:#fff7ff;background:rgba(255,255,255,.05);border:1.5px solid rgba(218,139,255,.25);outline:none;transition:border-color .2s,box-shadow .2s}
  #identityVerificationLayer #ivFullName:focus,#identityVerificationLayer #ivDocNumber:focus{border-color:#b75cff;box-shadow:0 0 0 4px rgba(183,92,255,.18)}
  #identityVerificationLayer .iv-country-trigger,#identityVerificationLayer .iv-document-trigger{width:100%;min-height:52px;padding:10px 14px;border-radius:15px;background:rgba(255,255,255,.05);border:1.5px solid rgba(218,139,255,.25);color:#fff7ff;font-size:14.5px;font-weight:700}
  #identityVerificationLayer .iv-country-menu,#identityVerificationLayer .iv-document-menu{border-radius:18px;border:1px solid rgba(218,139,255,.3);background:#1d102f;box-shadow:0 24px 56px rgba(0,0,0,.55);overflow:hidden}
  #identityVerificationLayer .iv-upload{padding:12px;border-radius:18px;border:1.5px dashed rgba(183,92,255,.5);background:rgba(183,92,255,.06)}
  #identityVerificationLayer .iv-file-control{min-height:60px;padding:9px 10px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(218,139,255,.2)}
  #identityVerificationLayer .iv-file-select{padding:11px 16px;border-radius:12px;font-size:13.5px;font-weight:900;color:#fff;background:linear-gradient(125deg,#b75cff,#9355e8);border:0;box-shadow:0 8px 20px rgba(147,85,232,.35)}
  #identityVerificationLayer .iv-file-name{font-size:12.5px;color:#cdb4e2}
  #identityVerificationLayer .iv-file-thumbnail{width:56px;height:50px;border-radius:12px}
  #identityVerificationLayer .iv-remove{padding:9px 13px;border-radius:11px;font-size:12.5px;font-weight:800;color:#ffacd7;background:rgba(241,120,220,.1);border:1px solid rgba(241,120,220,.4)}
  #identityVerificationLayer .iv-help{font-size:12px;line-height:1.75;color:#a98fc4;margin-top:9px}
  #identityVerificationLayer .iv-file-progress{font-size:12.5px}
  #identityVerificationLayer .iv-file-progress-track{height:8px;border-radius:999px}
  #identityVerificationLayer .iv-consent{display:flex;gap:10px;align-items:flex-start;margin-top:16px;padding:13px 14px;border-radius:15px;background:rgba(255,255,255,.04);border:1px solid rgba(218,139,255,.2);font-size:13px;line-height:1.8;color:#e8dcf5}
  #identityVerificationLayer .iv-consent input{width:20px;height:20px;flex:none;accent-color:#b75cff;margin-top:2px}
  #identityVerificationLayer .iv-actions{display:flex;gap:11px;margin-top:16px}
  #identityVerificationLayer .iv-primary{flex:1.6;min-height:54px;border-radius:16px;font-size:16px;font-weight:900;color:#fff;background:linear-gradient(125deg,#b75cff,#f178dc);border:0;box-shadow:0 14px 30px rgba(183,92,255,.4)}
  #identityVerificationLayer .iv-secondary{flex:1;min-height:54px;border-radius:16px;font-size:14.5px;font-weight:800;color:#e8dcf5;background:rgba(255,255,255,.06);border:1px solid rgba(218,139,255,.28)}
  #identityVerificationLayer .iv-verified-details{gap:11px;margin-top:14px}
  #identityVerificationLayer .iv-detail-row{padding:13px 15px;border-radius:15px;background:rgba(32,178,108,.09);border:1px solid rgba(32,178,108,.35);font-size:13.5px}
  #identityVerificationLayer .iv-privacy{font-size:12px;line-height:1.85;border-radius:15px;padding:13px 15px}
  #identityVerificationLayer .iv-message{font-size:13px}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-dialog{background:#fff;border:1px solid #eceef0;box-shadow:0 28px 70px rgba(15,23,42,.2)}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-header{border-bottom:1px solid #eceef0}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-mark{background:#0147ff;box-shadow:0 12px 26px rgba(1,71,255,.3)}
  html[data-assets-theme="light"] #identityVerificationLayer h2{color:#111}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-heading p{color:#666}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-close{background:#f2f4f3;border:1px solid #eceef0;color:#333}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-status{background:#eef3ff;border:1px solid #c9d8ff}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-status-icon{background:#0147ff}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-status strong{color:#111}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-status span{color:#555}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-field label{color:#222}
  html[data-assets-theme="light"] #identityVerificationLayer #ivFullName,html[data-assets-theme="light"] #identityVerificationLayer #ivDocNumber{background:#fff;border:1.5px solid #dfe3e8;color:#111}
  html[data-assets-theme="light"] #identityVerificationLayer #ivFullName:focus,html[data-assets-theme="light"] #identityVerificationLayer #ivDocNumber:focus{border-color:#0147ff;box-shadow:0 0 0 4px rgba(1,71,255,.14)}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-country-trigger,html[data-assets-theme="light"] #identityVerificationLayer .iv-document-trigger{background:#fff;border:1.5px solid #dfe3e8;color:#111}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-country-menu,html[data-assets-theme="light"] #identityVerificationLayer .iv-document-menu{background:#fff;border:1px solid #eceef0;box-shadow:0 24px 56px rgba(15,23,42,.18)}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-upload{border:1.5px dashed rgba(1,71,255,.45);background:#f5f8ff}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-file-control{background:#fff;border:1px solid #e3e8f2}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-file-select{background:#0147ff;box-shadow:0 8px 20px rgba(1,71,255,.28)}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-file-name{color:#666}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-help{color:#888}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-consent{background:#f7f8fa;border:1px solid #eceef0;color:#333}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-consent input{accent-color:#0147ff}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-primary{background:#0147ff;box-shadow:0 14px 30px rgba(1,71,255,.3)}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-secondary{background:#f2f4f3;border:1px solid #eceef0;color:#333}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-detail-row{background:#eafaf1;border:1px solid #b9e8cd;color:#14532d}

  /* Country picker: real flag images + roomy modern rows. */
  #identityVerificationLayer .iv-country-menu{padding:14px;border-radius:20px;max-height:min(420px,calc(100dvh - 180px))}
  #identityVerificationLayer .iv-country-menu-heading{font-size:13.5px;font-weight:900;color:#f0d9ff;margin-bottom:10px}
  #identityVerificationLayer .iv-country-search input{min-height:48px;border-radius:14px;font-size:14px;padding-inline-start:40px}
  #identityVerificationLayer .iv-country-search i{font-size:15px;inset-inline-start:14px}
  #identityVerificationLayer .iv-country-options{gap:6px;margin-top:10px}
  #identityVerificationLayer .iv-country-option{min-height:54px;padding:8px 10px;border-radius:15px;gap:12px}
  #identityVerificationLayer .iv-country-option-flag{width:40px;height:32px;border-radius:9px;background:rgba(255,255,255,.06);overflow:hidden;font-size:20px}
  #identityVerificationLayer .iv-country-option-flag img,#identityVerificationLayer .iv-country-flag img{width:100%;height:100%;object-fit:cover;display:block}
  #identityVerificationLayer .iv-country-option-name{font-size:14.5px;font-weight:750}
  #identityVerificationLayer .iv-country-option-code{font-size:11px;font-weight:900;letter-spacing:.06em;padding:4px 8px;border-radius:999px;background:rgba(183,92,255,.14);color:#e4baff;direction:ltr}
  #identityVerificationLayer .iv-country-option-check{width:24px;height:24px;font-size:11px}
  #identityVerificationLayer .iv-country-flag{width:42px;height:32px;flex:none;display:grid;place-items:center;border-radius:9px;overflow:hidden;background:rgba(255,255,255,.06);font-size:21px}
  #identityVerificationLayer .iv-country-trigger-copy strong{font-size:15px;font-weight:850}
  #identityVerificationLayer .iv-country-trigger-copy small{font-size:11.5px;color:#a98fc4;direction:ltr}
  #identityVerificationLayer .iv-country-chevron,#identityVerificationLayer .iv-document-chevron{font-size:13px;color:#cdb4e2}
  #identityVerificationLayer .iv-document-option{min-height:52px;border-radius:14px;font-size:14.5px;font-weight:750;padding:10px 12px}
  #identityVerificationLayer .iv-document-trigger-icon{width:38px;height:38px;display:grid;place-items:center;border-radius:12px;background:rgba(183,92,255,.16);color:#e4baff;font-size:17px}
  #identityVerificationLayer .iv-country-empty{font-size:13.5px;padding:26px 10px}
  #identityVerificationLayer .iv-country-option-flag,#identityVerificationLayer .iv-country-flag{position:relative;flex:none;white-space:nowrap;overflow:hidden;line-height:1}
  #identityVerificationLayer .iv-country-option-flag img.fxmt-flag-img,#identityVerificationLayer .iv-country-flag img.fxmt-flag-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  #identityVerificationLayer .fxmt-flag-code{font-size:12px;font-weight:900;letter-spacing:.05em;direction:ltr}
  #identityVerificationLayer .iv-country-option-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #identityVerificationLayer .iv-country-option-code,#identityVerificationLayer .iv-country-option-check,#identityVerificationLayer .iv-country-chevron{flex:none}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-country-menu-heading{color:#111}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-country-search input{background:#f7f8fa;border:1.5px solid #dfe3e8;color:#111}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-country-option{color:#222}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-country-option:hover,html[data-assets-theme="light"] #identityVerificationLayer .iv-country-option.is-selected{background:#eef3ff;border-color:#c9d8ff;color:#111}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-country-option-code{background:#eef3ff;color:#0147ff}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-country-option-flag,html[data-assets-theme="light"] #identityVerificationLayer .iv-country-flag{background:#f2f4f3;border:1px solid #eceef0}
  html[data-assets-theme="light"] #identityVerificationLayer .iv-document-trigger-icon{background:#eef3ff;color:#0147ff}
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
  // Versioned filename, e.g. FXMT-Global-<version>.apk, so downloads of
  // different versions never look identical. The versioned asset is
  // published by the build workflow; until it exists for a release the
  // download falls back to the stable app-debug.apk URL.
  function apkFileName(version){ return 'FXMT-Global-' + version + '.apk'; }
  function versionedApkUrl(version, info){
    // Ignore a stale versioned URL pointing at another release's file
    // (that file is deleted from android-latest, so it 404s).
    if (info && info.versionedApkUrl &&
        (!version || info.versionedApkUrl.indexOf(apkFileName(version)) !== -1 ||
         info.versionedApkUrl.indexOf('FXMT-Global-') === -1)) return info.versionedApkUrl;
    return version ? RELEASE_BASE + apkFileName(version) : APK;
  }
  // Ordered download mirrors: primary first, fallbacks if it is down or
  // unreachable on the user's network (e.g. GitHub needing a proxy).
  function apkUrls(version, info){
    var urls = [];
    function add(u){ if (u && urls.indexOf(u) === -1) urls.push(u); }
    if (info && info.apkUrls && info.apkUrls.length) info.apkUrls.forEach(add);
    add(versionedApkUrl(version, info));
    if (version) add(RELEASE_BASE + apkFileName(version));
    add(APK);
    return urls;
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

  // Background update download via the native FxmtUpdate plugin
  // (Android DownloadManager): keeps downloading after the app is
  // closed, resumes after connection loss, and on next open a finished
  // APK is offered as «التحديث جاهز للتثبيت». Install is always manual.
  function updatePlugin(){ return Cap.Plugins && Cap.Plugins.FxmtUpdate; }
  function saveDlState(st){
    try { localStorage.setItem('fxmt-update-download', JSON.stringify(st)); } catch (e) {}
  }
  function clearDlState(){
    try { localStorage.removeItem('fxmt-update-download'); } catch (e) {}
  }
  function dlCard(titleText, subHtml){
    closeDl();
    var upd = document.getElementById('fxmt-update');
    if (upd) upd.remove();
    var d = document.createElement('div'); d.id = 'fxmt-dl';
    d.innerHTML = '<div class="card">' +
      '<div class="iconwrap"><img src="fxmt-512.png" alt="FXMT Global"></div>' +
      '<h2 class="t"></h2><p class="sub"></p>' +
      '<div class="bar indet"><div class="fill"></div></div>' +
      '<div class="pct">…</div><div class="mb">جارٍ الاتصال…</div>' +
      '<div class="row"></div></div>';
    d.querySelector('.t').textContent = titleText;
    d.querySelector('.sub').innerHTML = subHtml;
    document.body.appendChild(d);
    return d;
  }
  function showReadyCard(version, path){
    if (window.__fxmtReadyShown === version) return;
    window.__fxmtReadyShown = version;
    closeDl();
    var d = dlCard('التحديث جاهز للتثبيت',
      '<span dir="ltr">v' + version + '</span> جاهز — ثبّته الآن أو لاحقاً.');
    d.querySelector('.bar').classList.remove('indet');
    d.querySelector('.fill').style.width = '100%';
    d.querySelector('.pct').textContent = '100%';
    d.querySelector('.mb').textContent = 'تم التنزيل بنجاح';
    var row = d.querySelector('.row');
    row.innerHTML = '<button class="main install">تثبيت الآن</button><button class="ghost later">لاحقاً</button>';
    row.querySelector('.later').onclick = closeDl;
    row.querySelector('.install').onclick = function(){
      installApk(path).catch(function(){ toast('تعذر فتح مثبّت الحزم، اسمح بتثبيت التطبيقات لـ FXMT Global ثم حاول مجدداً'); });
    };
  }
  function watchBgDownload(remote, info, urls, urlIndex){
    var UP = updatePlugin();
    var d = dlCard('جارٍ تنزيل التحديث',
      '<span dir="ltr">v' + (remote || '') + '</span> يُنزَّل في الخلفية — جاهز عند عودتك.');
    var bar = d.querySelector('.bar'), fill = d.querySelector('.fill'),
        pct = d.querySelector('.pct'), mb = d.querySelector('.mb'),
        title = d.querySelector('.t'), sub = d.querySelector('.sub'),
        row = d.querySelector('.row');
    row.innerHTML = '<button class="main hide">متابعة بالخلفية</button><button class="ghost cancel">إلغاء التنزيل</button>';
    var timer = null, stopped = false;
    function stop(){ stopped = true; if (timer) clearInterval(timer); }
    row.querySelector('.hide').onclick = function(){ stop(); closeDl(); toast('يستمر التنزيل في الخلفية'); startReadyWatcher(); };
    row.querySelector('.cancel').onclick = function(){
      stop(); clearDlState();
      UP.cancel().catch(function(){});
      closeDl(); toast('تم إلغاء التنزيل');
    };
    function poll(){
      UP.status().then(function(st){
        if (stopped || !st) return;
        if (st.state === 'complete') {
          stop();
          if (st.valid && st.path) { closeDl(); showReadyCard(st.version || remote, st.path); }
          else { clearDlState(); UP.cancel().catch(function(){}); showBgError(remote, info); }
          return;
        }
        if (st.state === 'failed' || st.state === 'none') {
          stop();
          if (urls && urlIndex + 1 < urls.length) {
            startBgDownload(remote, info, urls, urlIndex + 1);
          } else showBgError(remote, info);
          return;
        }
        var done = st.bytes || st.fileSize || 0, total = (st.total > 0 ? st.total : 0) || (info && info.apkSize) || 0;
        if (done > 0) {
          bar.classList.remove('indet');
          if (total > 0) {
            var pc = Math.min(100, Math.round(done * 100 / total));
            fill.style.width = pc + '%'; pct.textContent = pc + '%';
            mb.textContent = fmtMb(done) + ' / ' + fmtMb(total);
          } else { pct.textContent = fmtMb(done).replace(' MB',''); mb.textContent = fmtMb(done); }
        }
        if (st.state === 'paused') mb.textContent = 'متوقف مؤقتاً بانتظار الاتصال… سيستأنف تلقائياً';
      }).catch(function(){});
    }
    poll();
    timer = setInterval(poll, 900);
  }
  function showBgError(remote, info){
    var d = dlCard('تعذر تنزيل التحديث',
      'تعذّر إكمال التنزيل في الخلفية. تحقق من اتصالك بالإنترنت وحاول مجدداً.');
    d.querySelector('.bar').classList.remove('indet');
    d.querySelector('.pct').textContent = '';
    d.querySelector('.mb').textContent = '';
    var row = d.querySelector('.row');
    row.innerHTML = '<button class="main retry">إعادة المحاولة</button><button class="ghost close">إغلاق</button>';
    row.querySelector('.close').onclick = closeDl;
    row.querySelector('.retry').onclick = function(){ startDownload(remote, info); };
  }
  function startBgDownload(remote, info, urls, urlIndex){
    var UP = updatePlugin();
    var url = urls[urlIndex || 0];
    var saveName = remote ? apkFileName(remote) : 'fxmt-update.apk';
    saveDlState({ version: remote, fileName: saveName, url: url, startedAt: Date.now() });
    UP.cancel().catch(function(){}).then(function(){
      return UP.start({ url: url, fileName: saveName, version: remote || '' });
    }).then(function(){ watchBgDownload(remote, info, urls, urlIndex || 0); startReadyWatcher(); })
      .catch(function(){
        if (urlIndex + 1 < urls.length) startBgDownload(remote, info, urls, urlIndex + 1);
        else showBgError(remote, info);
      });
  }
  // On app open: a download finished in the background is offered for
  // install; one still running reopens its progress card. A finished
  // file for the already-installed version is cleaned up silently.
  var readyWatcher = null;
  function startReadyWatcher(){
    if (readyWatcher) return;
    readyWatcher = setInterval(function(){
      var UP = updatePlugin();
      if (!UP || !UP.status) return;
      UP.status().then(function(st){
        if (!st || st.state === 'none') { clearInterval(readyWatcher); readyWatcher = null; return; }
        if (st.state === 'complete' && st.valid && st.path && newer(st.version, CURRENT)) {
          clearInterval(readyWatcher); readyWatcher = null;
          showReadyCard(st.version, st.path);
        } else if (st.state === 'failed') { clearInterval(readyWatcher); readyWatcher = null; }
      }).catch(function(){});
    }, 2500);
  }
  function checkPendingDownload(){
    var UP = updatePlugin();
    if (!UP || !UP.status) return;
    UP.status().then(function(st){
      if (!st || st.state === 'none' || !st.version) return;
      if (!newer(st.version, CURRENT)) {
        clearDlState(); UP.cancel().catch(function(){}); return;
      }
      if (st.state === 'complete' && st.valid && st.path) showReadyCard(st.version, st.path);
      else if (st.state === 'running' || st.state === 'paused') { watchBgDownload(st.version, latestInfo); startReadyWatcher(); }
    }).catch(function(){});
  }
  function startDownload(remote, info){
    var FS = Cap.Plugins && Cap.Plugins.Filesystem;
    var FO = Cap.Plugins && Cap.Plugins.FileOpener;
    info = info || latestInfo;
    var versionedUrl = versionedApkUrl(remote, info);
    if (!FS || !FS.downloadFile || !FO || !FO.open) { browserDownload(versionedUrl); return; }
    var saveName = remote ? apkFileName(remote) : 'fxmt-update.apk';
    if (updatePlugin()) { startBgDownload(remote, info, apkUrls(remote, info), 0); return; }
    var upd = document.getElementById('fxmt-update');
    if (upd) upd.remove();
    closeDl();
    var state = dlState = { cancelled: false, path: null, listener: null };
    var d = document.createElement('div'); d.id = 'fxmt-dl';
    d.innerHTML = '<div class="card">' +
      '<div class="iconwrap"><img src="fxmt-512.png" alt="FXMT Global"></div>' +
      '<h2 class="t">جارٍ تنزيل التحديث</h2>' +
      '<p class="sub"><span dir="ltr">v' + (remote || '') + '</span> يُنزَّل الآن — أبقِ التطبيق مفتوحاً.</p>' +
      '<div class="bar indet"><div class="fill"></div></div>' +
      '<div class="pct">…</div><div class="mb">جارٍ الاتصال…</div>' +
      '<div class="row"><button class="ghost cancel">إلغاء</button></div>' +
      '</div>';
    document.body.appendChild(d);
    var bar = d.querySelector('.bar'), fill = d.querySelector('.fill'), pct = d.querySelector('.pct'),
        mb = d.querySelector('.mb'), title = d.querySelector('.t'),
        sub = d.querySelector('.sub'), row = d.querySelector('.row');
    function cleanupListener(){
      if (state.listener && state.listener.remove) state.listener.remove();
      state.listener = null;
      if (state.poll) { clearInterval(state.poll); state.poll = null; }
      if (state.watchdog) { clearTimeout(state.watchdog); state.watchdog = null; }
    }
    function renderProgress(done, total){
      if (!done) return;
      state.gotBytes = true;
      bar.classList.remove('indet');
      if (total > 0) {
        var pc = Math.min(100, Math.round(done * 100 / total));
        fill.style.width = pc + '%'; pct.textContent = pc + '%';
        mb.textContent = fmtMb(done) + ' / ' + fmtMb(total);
      } else {
        pct.textContent = fmtMb(done).replace(' MB','');
        mb.textContent = fmtMb(done);
      }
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
      bar.classList.remove('indet'); fill.style.width = '100%'; pct.textContent = '100%';
      row.innerHTML = '<button class="main install">تثبيت الآن</button><button class="ghost close">إغلاق</button>';
      row.querySelector('.close').onclick = closeDl;
      row.querySelector('.install').onclick = function(){
        installApk(state.path).catch(function(){ toast('تعذر فتح مثبّت الحزم، جرّب التنزيل عبر المتصفح'); });
      };
      // Open the system installer straight away; this screen stays
      // behind it so «تثبيت الآن» remains available if it is dismissed.
      installApk(state.path).catch(function(){});
    }
    function showError(detail){
      bar.classList.remove('indet');
      title.textContent = 'تعذر تنزيل التحديث';
      sub.textContent = 'حدث خطأ أثناء التنزيل، تحقق من اتصال الإنترنت وحاول مرة أخرى.' + (detail ? ' (' + detail + ')' : '');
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
      state.gotBytes = false;
      bar.classList.add('indet');
      fill.style.width = '0%'; pct.textContent = '…'; mb.textContent = 'جارٍ الاتصال…';
      // Watchdog: if no bytes arrive within 25s (stalled connection /
      // redirect hang), fall through to the next URL or the error screen
      // instead of sitting at 0% forever. The native transfer may still
      // finish in the background; a generation counter makes its result
      // ignored once we have moved on.
      var gen = state.gen = (state.gen || 0) + 1;
      if (state.watchdog) clearTimeout(state.watchdog);
      state.watchdog = setTimeout(function(){
        if (state.cancelled || state.gen !== gen || state.gotBytes) return;
        if (idx + 1 < urls.length) attempt(idx + 1);
        else { cleanupListener(); showError('انتهت مهلة الاتصال'); }
      }, 25000);
      // Progress fallback: poll the growing cache file size. The native
      // writer streams to this file, so its size is live progress even
      // if 'progress' listener events never fire in the WebView.
      if (state.poll) clearInterval(state.poll);
      if (FS.stat) state.poll = setInterval(function(){
        if (state.cancelled || state.gen !== gen) return;
        FS.stat({ path: saveName, directory: 'CACHE' }).then(function(st){
          if (st && st.size > 0 && state.gen === gen) renderProgress(st.size, state.total || 0);
        }).catch(function(){});
      }, 600);
      FS.downloadFile({ url: url, path: saveName, directory: 'CACHE', progress: true, recursive: true, connectTimeout: 15000, readTimeout: 60000 })
        .then(function(res){
          if (state.gen !== gen) return;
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
        .catch(function(err){
          if (state.cancelled || state.gen !== gen) return;
          if (idx + 1 < urls.length) { attempt(idx + 1); return; }
          cleanupListener();
          showError(err && err.message ? String(err.message).slice(0, 80) : '');
        });
    }
    // Register the progress listener first and only then start the
    // download, so early progress events are never missed.
    var started = false;
    function begin(){ if (!started) { started = true; attempt(0); } }
    try {
      var lp = FS.addListener('progress', function(ev){
        if (state.cancelled || !ev) return;
        if (ev.contentLength > 0) state.total = ev.contentLength;
        renderProgress(ev.bytes || 0, state.total || 0);
      });
      if (lp && lp.then) lp.then(function(handle){ state.listener = handle; begin(); }).catch(begin);
      else begin();
    } catch (e) { begin(); }
    setTimeout(begin, 1500);
  }
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>';
  function show(remote, info){
    if (document.getElementById('fxmt-update') || document.getElementById('fxmt-dl')) return;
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
        if (j && j.version) { latestInfo = j; }
        if (j && j.version && newer(j.version, CURRENT)) show(j.version, j);
        else if (manual) toast('أحدث إصدار مثبت (' + CURRENT + ')');
      })
      .catch(function(){ if (manual) toast('تعذر التحقق من التحديثات، تحقق من الاتصال'); });
  }
  setTimeout(checkPendingDownload, 900);
  document.addEventListener('visibilitychange', function(){
    if (!document.hidden) checkPendingDownload();
  });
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
    var centerPage = document.getElementById('fxmt-center');
    if (centerPage) { centerPage.remove(); return; }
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
<script id="fxmt-android-push">
(function(){
  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;
  var Push = Cap.Plugins && Cap.Plugins.PushNotifications;
  var Local = Cap.Plugins && Cap.Plugins.LocalNotifications;
  if (!Push) return;
  var API = 'https://script.google.com/macros/s/AKfycbwghouvy96CpKDUxUNIlDSYFFOacteOSxblynfEBnx-phH3aUu8pc2oKAtKBd0dIjseig/exec';
  var TOKEN_KEY = 'fxmt-push-token-v1', ENABLED_KEY = 'fxmt-push-enabled-v1', DEVICE_KEY = 'fxmt-device-id-v1', SEEN_KEY = 'fxmt-notif-seen-v1',
      ASKED_KEY = 'fxmt-push-asked-v1', SENT_KEY = 'fxmt-push-sent-v1';
  function lsGet(k){ try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k,v){ try { localStorage.setItem(k,v); } catch (e) {} }
  function enabled(){ return lsGet(ENABLED_KEY) !== '0'; }
  function currentUser(){
    var u = null;
    try { u = JSON.parse(localStorage.getItem('fxmt-current-user-v1') || 'null'); } catch (e) {}
    return {
      id: (u && (u.serverId || u.id)) || lsGet('uid') || lsGet('userId') || '',
      username: (u && u.username) || lsGet('username') || '',
      email: (u && u.email) || lsGet('email') || ''
    };
  }
  function loggedIn(){ var u = currentUser(); return !!(u.id || u.username || u.email); }
  function toast(msg){
    var t = document.getElementById('fxmt-exit-toast');
    if (!t){ t = document.createElement('div'); t.id='fxmt-exit-toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function(){ t.classList.remove('show'); }, 3200);
  }
  // Slow connections/VPNs often drop the first Apps Script request;
  // retry network failures with growing delay. Admin send passes
  // attempts=1 with a long timeout: server-side FCM delivery can take
  // over a minute, and retrying could duplicate the notification.
  function fetchRetry(payload, onAttempt, maxAttempts, timeoutMs){
    var attempt = 0;
    maxAttempts = maxAttempts || 3;
    timeoutMs = timeoutMs || 60000;
    function tryOnce(){
      attempt++;
      if (onAttempt) onAttempt(attempt);
      var ctrl = ('AbortController' in window) ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, timeoutMs) : null;
      var opts = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(payload) };
      if (ctrl) opts.signal = ctrl.signal;
      return fetch(API, opts).then(function(r){
        if (timer) clearTimeout(timer);
        return r.json();
      }).catch(function(err){
        if (timer) clearTimeout(timer);
        if (attempt >= maxAttempts) throw err;
        return new Promise(function(res){ setTimeout(res, attempt * 2500); }).then(tryOnce);
      });
    }
    return tryOnce();
  }
  function deviceId(){
    var d = lsGet(DEVICE_KEY);
    if (!d) { d = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); lsSet(DEVICE_KEY, d); }
    return d;
  }
  var APP_VERSION = ${JSON.stringify(appVersion)};
  var lastTokenSentAt = 0, lastTokenSentKey = '';
  function sendToken(token, action, force){
    var u = currentUser();
    if (!token) return Promise.resolve();
    // Register even before login (anonymous device): broadcasts such
    // as session reminders must reach every installed phone, not only
    // phones that happened to log in after updating. On login the same
    // deviceId row is re-sent with the account linked.
    var who = String(u.id || u.username || u.email || '');
    var key = token + '|' + who;
    if (!force && action !== 'unregisterPushToken' &&
        key === lastTokenSentKey && Date.now() - lastTokenSentAt < 30 * 60 * 1000)
      return Promise.resolve();
    var body = { action: action || 'registerPushToken', token: token, platform: 'android', deviceId: deviceId(),
      appVersion: APP_VERSION, language: (localStorage.getItem('fxmt-wallet-language')||navigator.language||'en').slice(0,2),
      userId: String(u.id || ''), username: u.username, email: u.email,
      sessionToken: lsGet('fxmt-auth-session-v1') };
    return fetchRetry(body).then(function(res){
        if (res && res.success === false) throw new Error(res.error || 'register_failed');
        lastTokenSentAt = Date.now(); lastTokenSentKey = key;
        if ((action || 'registerPushToken') === 'registerPushToken')
          lsSet(SENT_KEY, key);
      }).catch(function(){ lastTokenSentAt = 0; });
  }
  function createChannels(){
    if (!Push.createChannel && !(Local && Local.createChannel)) return;
    [['prices','تنبيهات الأسعار','إشعارات وصول الأسعار إلى الهدف'],
     ['transactions','الإيداع والسحب','إشعارات عمليات الإيداع والسحب'],
     ['sessions','جلسات التزامن','إشعارات بدء جلسات التزامن'],
     ['general','إشعارات عامة','أخبار وإعلانات FXMT Global']].forEach(function(c){
      try { if (Push.createChannel) Push.createChannel({ id: c[0], name: c[1],
        description: c[2], importance: 5, visibility: 1, vibration: true }); } catch (e) {}
      try { if (Local && Local.createChannel) Local.createChannel({ id: c[0],
        name: c[1], description: c[2], importance: 5, visibility: 1,
        vibration: true }); } catch (e) {}
    });
  }
  var registering = false, registerAttempts = 0, lastRegisterAt = 0;
  function register(){
    if (registering || !enabled()) return;
    // Heartbeat calls this often; only re-register with FCM hourly
    // (token rotation) or when retrying a failure / no token yet.
    if (lsGet(TOKEN_KEY) && registerAttempts === 0 &&
        Date.now() - lastRegisterAt < 60 * 60 * 1000) return;
    registering = true; lastRegisterAt = Date.now();
    createChannels();
    Push.register().catch(function(){ registering = false; scheduleRegisterRetry(); });
  }
  // FCM registration can fail transiently (Play services busy, network
  // down, VPN switching). Retry with backoff instead of giving up
  // until the next app open — a silent failure here means this phone
  // receives nothing at all.
  function scheduleRegisterRetry(){
    if (registerAttempts >= 6) return;
    registerAttempts++;
    setTimeout(function(){ ensurePermissionAndRegister(); },
      Math.min(60000, registerAttempts * 10000));
  }
  Push.addListener('registration', function(ev){
    registering = false; registerAttempts = 0;
    var token = ev && ev.value;
    if (!token) return;
    lsSet(TOKEN_KEY, token);
    // Always re-send: if the server ever pruned this token, the old
    // SENT_KEY gate would silence the device forever.
    sendToken(token, 'registerPushToken', true);
  });
  Push.addListener('registrationError', function(){ registering = false; scheduleRegisterRetry(); });
  // FCM notification messages arriving while the app is in the
  // foreground are NOT shown by Android in the tray/lock screen;
  // Capacitor only emits pushNotificationReceived. Login alerts
  // always arrive in the foreground, so re-post every foreground
  // push as a real system notification (same channel) so the user
  // also gets the external notification, not only the bell.
  function showSystemNotification(n){
    if (!Local || !Local.schedule) return;
    var data = (n && n.data) || {};
    var channel = String(data.channel || '');
    if (['prices','transactions','sessions','general'].indexOf(channel) < 0) {
      channel = { deposit:'transactions', withdraw:'transactions',
        transfer:'transactions', price:'prices', session:'sessions',
        verification:'general', login:'general' }[String(data.type || '')] || 'general';
    }
    // Exactly-once: server eventId is the identity. A persistent
    // seen-list drops any second delivery of the same event; the
    // local notification id derives from it so reposts replace.
    var eventId = String(data.eventId || '');
    if (eventId) {
      var seen = [];
      try { seen = JSON.parse(lsGet(SEEN_KEY) || '[]'); } catch (e) {}
      if (seen.indexOf(eventId) >= 0) return;
      seen.push(eventId);
      lsSet(SEEN_KEY, JSON.stringify(seen.slice(-100)));
    }
    var hashSource = eventId || ((n.title || '') + '|' + (n.body || '') + '|' +
      String(data.type || ''));
    var hash = 0;
    for (var hi = 0; hi < hashSource.length; hi++)
      hash = ((hash << 5) - hash + hashSource.charCodeAt(hi)) | 0;
    if (!eventId) {
      var dedupeKey = 'fxmt-notif-shown-' + (hash >>> 0);
      var lastShown = Number(lsGet(dedupeKey) || 0);
      if (Date.now() - lastShown < 90 * 1000) return;
      lsSet(dedupeKey, String(Date.now()));
    }
    try {
      Local.schedule({ notifications: [{
        id: (hash >>> 0) % 2000000000,
        title: n.title || 'FXMT Global',
        body: n.body || '',
        channelId: channel,
        extra: Object.assign({}, data, { title: n.title || '', body: n.body || '' })
      }] }).catch(function(){});
    } catch (e) {}
  }
  Push.addListener('pushNotificationReceived', function(n){
    if (!n) return;
    // No in-app toast: external system notification + bell only.
    showSystemNotification(n);
    // Server stored it in the bell before sending; refresh shortly.
    setTimeout(function(){ fetchBell(); }, 1500);
  });
  if (Local && Local.addListener) {
    Local.addListener('localNotificationActionPerformed', function(ev){
      var data = (ev && ev.notification && ev.notification.extra) || {};
      openNotificationCenter(data.eventId || '', data);
    });
  }
  Push.addListener('pushNotificationActionPerformed', function(ev){
    var n = (ev && ev.notification) || {};
    var data = Object.assign({}, n.data || {},
      { title: n.title || '', body: n.body || '' });
    openNotificationCenter(data.eventId || '', data);
  });
  // Ask for the native notification permission immediately on first
  // app open after install, before login (owner request). Native
  // system dialog only, no custom modal. The token is stored on
  // registration and sent to the backend once the user logs in
  // (periodic check below). If denied, never nag on later opens;
  // the settings row can re-request.
  function ensurePermissionAndRegister(){
    if (!enabled()) return;
    Push.checkPermissions().then(function(res){
      var state = res && res.receive;
      if (state === 'granted') { register(); return; }
      if (state === 'denied') return;
      if (window.__fxmtPushAsked || lsGet(ASKED_KEY)) return;
      window.__fxmtPushAsked = true;
      setTimeout(function(){
        Push.requestPermissions().then(function(r){
          lsSet(ASKED_KEY, '1');
          if (r && r.receive === 'granted') { lsSet(ENABLED_KEY, '1'); register(); }
        }).catch(function(){});
      }, 600);
    }).catch(function(){});
  }
  // Account rows must survive platform rerenders/theme switches and
  // must not depend on one single anchor existing.
  function accountMenuList(){
    return document.querySelector('#accountDrawer .account-menu-list') ||
      document.querySelector('.account-menu-list');
  }
  function accountAnchor(){
    return document.querySelector("[data-account-action='download']") ||
      document.getElementById('assetsThemeToggle') ||
      document.querySelector("[data-account-action='terms']") ||
      document.querySelector("[data-account-action='logout']");
  }
  function insertAccountRow(row, afterEl){
    var list = accountMenuList();
    if (afterEl && afterEl.parentNode) {
      if (row.parentNode !== afterEl.parentNode || row.previousSibling !== afterEl)
        afterEl.parentNode.insertBefore(row, afterEl.nextSibling);
      return true;
    }
    if (list) { if (row.parentNode !== list) list.appendChild(row); return true; }
    return false;
  }
  // Settings toggle row, cloned next to the «تحميل التطبيق» row.
  function addSettingsRow(){
    var existing = document.getElementById('fxmtPushToggle');
    if (existing) {
      insertAccountRow(existing, document.getElementById('fxmtCenterRow') || accountAnchor());
      return;
    }
    var anchor = document.getElementById('fxmtCenterRow') || accountAnchor();
    if (!anchor && !accountMenuList()) return;
    var row = document.createElement('button');
    row.className = 'account-menu-item'; row.type = 'button'; row.id = 'fxmtPushToggle';
    row.setAttribute('aria-pressed', enabled() ? 'true' : 'false');
    row.innerHTML = '<span class="account-menu-icon"><svg class="account-menu-line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/></svg></span>' +
      '<span class="account-menu-copy"><strong>الإشعارات</strong>' +
      '<small id="fxmtPushState">' + (enabled() ? 'جارٍ التحقق…' : 'متوقفة') + '</small></span>' +
      '<span class="assets-theme-switch" aria-hidden="true"><span></span></span>';
    if (!insertAccountRow(row, anchor)) return;
    if (enabled() && Push.checkPermissions) {
      Push.checkPermissions().then(function(res){
        var el = document.getElementById('fxmtPushState');
        if (!el) return;
        el.textContent = res && res.receive === 'granted' ? 'مفعّلة'
          : 'غير مسموحة — فعّلها من إعدادات الهاتف';
      }).catch(function(){});
    }
    row.onclick = function(){
      var stateEl = document.getElementById('fxmtPushState');
      if (enabled()) {
        lsSet(ENABLED_KEY, '0');
        row.setAttribute('aria-pressed', 'false');
        if (stateEl) stateEl.textContent = 'متوقفة';
        sendToken(lsGet(TOKEN_KEY), 'unregisterPushToken');
        toast('تم إيقاف الإشعارات');
      } else {
        lsSet(ENABLED_KEY, '1');
        row.setAttribute('aria-pressed', 'true');
        if (stateEl) stateEl.textContent = 'مفعّلة';
        Push.requestPermissions().then(function(res){
          if (res && res.receive === 'granted') { register(); toast('تم تفعيل الإشعارات'); }
          else toast('اسمح بالإشعارات من إعدادات الهاتف');
        }).catch(function(){});
      }
    };
  }
  // Admin-only «إرسال إشعار»: platform has no admin flag, so the row is
  // shown only for the owner's account or a device with the admin secret
  // saved; sending always requires PUSH_ADMIN_SECRET (checked server-side,
  // stored only in this device's localStorage, never hardcoded).
  var ADMIN_SECRET_KEY = 'fxmt-admin-push-secret-v1';
  function isAdminDevice(){
    var u = currentUser();
    return String(u.username || '').toLowerCase() === 'miral' || !!lsGet(ADMIN_SECRET_KEY);
  }
  function adminStyles(){
    if (document.getElementById('fxmt-admin-push-style')) return;
    var st = document.createElement('style'); st.id = 'fxmt-admin-push-style';
    st.textContent =
      '#fxmt-admin-push{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;background:rgba(5,2,12,.62);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}' +
      '#fxmt-admin-push .card{width:100%;max-width:330px;color:#fff7ff;padding:18px;border-radius:24px;background:#1d102f;border:1px solid rgba(218,139,255,.3);box-shadow:0 24px 56px rgba(0,0,0,.55)}' +
      '#fxmt-admin-push h2{margin:0 0 12px;font-size:18px;font-weight:900;text-align:center}' +
      '#fxmt-admin-push label{display:block;font-size:12.5px;font-weight:700;color:#c6aed8;margin:10px 2px 5px}' +
      '#fxmt-admin-push input,#fxmt-admin-push textarea{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:13px;border:1px solid rgba(218,139,255,.35);background:rgba(255,255,255,.06);color:#fff7ff !important;-webkit-text-fill-color:#fff7ff;font-size:14px;font-family:inherit;outline:none}' +
      '#fxmt-admin-push input::placeholder,#fxmt-admin-push textarea::placeholder{color:#9d86b5;opacity:1}' +
      '#fxmt-admin-push .hint{font-size:11.5px;color:#9d86b5;margin:5px 2px 0;line-height:1.5}' +
      '#fxmt-admin-push textarea{min-height:74px;resize:vertical}' +
      '#fxmt-admin-push .seg{display:flex;gap:8px}' +
      '#fxmt-admin-push .seg button{flex:1;padding:9px;border-radius:12px;border:1px solid rgba(218,139,255,.35);background:rgba(255,255,255,.06);color:#c6aed8;font-weight:800;font-size:13px}' +
      '#fxmt-admin-push .seg button.on{background:linear-gradient(135deg,#9355e8,#f178dc);color:#fff;border-color:transparent}' +
      '#fxmt-admin-push .send{width:100%;margin-top:14px;padding:12px;border:0;border-radius:14px;background:linear-gradient(135deg,#9355e8,#f178dc);color:#fff;font-weight:900;font-size:15px}' +
      '#fxmt-admin-push .send:disabled{opacity:.55}' +
      '#fxmt-admin-push .cancel{width:100%;margin-top:8px;padding:10px;border-radius:14px;border:1px solid rgba(218,139,255,.3);background:transparent;color:#c6aed8;font-weight:700}' +
      'html[data-assets-theme="light"] #fxmt-admin-push{background:rgba(15,23,42,.45)}' +
      'html[data-assets-theme="light"] #fxmt-admin-push .card{color:#111;background:#fff;border:1px solid #eceef0}' +
      'html[data-assets-theme="light"] #fxmt-admin-push label{color:#777}' +
      'html[data-assets-theme="light"] #fxmt-admin-push input,html[data-assets-theme="light"] #fxmt-admin-push textarea{background:#f7f8fa;border:1px solid #e3e6ea;color:#111 !important;-webkit-text-fill-color:#111}' +
      'html[data-assets-theme="light"] #fxmt-admin-push input::placeholder,html[data-assets-theme="light"] #fxmt-admin-push textarea::placeholder{color:#9aa0a6;opacity:1}' +
      'html[data-assets-theme="light"] #fxmt-admin-push .hint{color:#888}' +
      'html[data-assets-theme="light"] #fxmt-admin-push .seg button{background:#f2f4f3;border:1px solid #eceef0;color:#555}' +
      'html[data-assets-theme="light"] #fxmt-admin-push .seg button.on{background:#0147ff;color:#fff;border-color:transparent}' +
      'html[data-assets-theme="light"] #fxmt-admin-push .send{background:#0147ff}' +
      'html[data-assets-theme="light"] #fxmt-admin-push .cancel{color:#333;background:#f2f4f3;border:1px solid #eceef0}';
    document.head.appendChild(st);
  }
  function openAdminPush(){
    adminStyles();
    var old = document.getElementById('fxmt-admin-push');
    if (old) old.remove();
    var wrap = document.createElement('div'); wrap.id = 'fxmt-admin-push';
    wrap.innerHTML = '<div class="card"><h2>إرسال إشعار</h2>' +
      '<label>العنوان</label><input id="fxmtApTitle" value="FXMT Global 🔔">' +
      '<label>نص الإشعار</label><textarea id="fxmtApBody" placeholder="اكتب نص الإشعار..."></textarea>' +
      '<label>الإرسال إلى</label><div class="seg">' +
      '<button type="button" id="fxmtApAll" class="on">الكل</button>' +
      '<button type="button" id="fxmtApSome">مستخدمين محددين</button></div>' +
      '<div id="fxmtApUsersWrap" style="display:none"><label>المستخدمون المحددون</label>' +
      '<input id="fxmtApUsers" placeholder="اكتب اسم المستخدم هنا">' +
      '<div class="hint">اكتب اسم المستخدم، ولأكثر من واحد افصل بينهم بفاصلة. مثال: ahmad, sara</div></div>' +
      '<label>كلمة سر الإدارة</label><input id="fxmtApSecret" type="password" placeholder="PUSH_ADMIN_SECRET">' +
      '<button type="button" class="send" id="fxmtApSend">إرسال الآن</button>' +
      '<button type="button" class="cancel" id="fxmtApCancel">إلغاء</button></div>';
    document.body.appendChild(wrap);
    var target = 'all';
    var allBtn = wrap.querySelector('#fxmtApAll'), someBtn = wrap.querySelector('#fxmtApSome');
    var usersWrap = wrap.querySelector('#fxmtApUsersWrap');
    allBtn.onclick = function(){ target = 'all'; allBtn.classList.add('on'); someBtn.classList.remove('on'); usersWrap.style.display = 'none'; };
    someBtn.onclick = function(){ target = 'some'; someBtn.classList.add('on'); allBtn.classList.remove('on'); usersWrap.style.display = ''; };
    wrap.querySelector('#fxmtApSecret').value = lsGet(ADMIN_SECRET_KEY);
    wrap.querySelector('#fxmtApCancel').onclick = function(){ wrap.remove(); };
    wrap.addEventListener('click', function(e){ if (e.target === wrap) wrap.remove(); });
    var sendBtn = wrap.querySelector('#fxmtApSend');
    sendBtn.onclick = function(){
      var title = wrap.querySelector('#fxmtApTitle').value.trim() || 'FXMT Global';
      var body = wrap.querySelector('#fxmtApBody').value.trim();
      var secret = wrap.querySelector('#fxmtApSecret').value.trim();
      var users = wrap.querySelector('#fxmtApUsers').value.trim();
      if (!body) { toast('اكتب نص الإشعار أولاً'); return; }
      if (!secret) { toast('أدخل كلمة سر الإدارة'); return; }
      if (target === 'some' && !users) { toast('اكتب أسماء المستخدمين'); return; }
      sendBtn.disabled = true; sendBtn.textContent = 'جارٍ الإرسال، قد يستغرق حتى دقيقة...';
      fetchRetry({ action: 'adminSendPush', secret: secret, title: title,
          body: body, channel: 'general',
          target: target === 'all' ? 'all' : users.split(',').map(function(s){ return s.trim(); }).filter(Boolean) },
        null, 1, 120000)
        .then(function(res){
          if (res && res.success) {
            lsSet(ADMIN_SECRET_KEY, secret);
            wrap.remove();
            toast('تم إرسال الإشعار إلى ' + (res.sent || 0) + ' جهاز ✅');
          } else if (res && res.error === 'unauthorized') {
            toast('كلمة سر الإدارة غير صحيحة');
            sendBtn.disabled = false; sendBtn.textContent = 'إرسال الآن';
          } else {
            toast('فشل الإرسال، حاول مرة أخرى');
            sendBtn.disabled = false; sendBtn.textContent = 'إرسال الآن';
          }
        })
        .catch(function(){
          toast('تعذر الاتصال بالخادم، تحقق من الإنترنت وحاول مرة أخرى');
          sendBtn.disabled = false; sendBtn.textContent = 'إرسال الآن';
        });
    };
  }
  function addAdminRow(){
    if (!isAdminDevice()) return;
    var existing = document.getElementById('fxmtAdminPushRow');
    if (existing) {
      insertAccountRow(existing, document.getElementById('fxmtPushToggle') || accountAnchor());
      return;
    }
    var anchor = document.getElementById('fxmtPushToggle') || accountAnchor();
    if (!anchor && !accountMenuList()) return;
    var row = document.createElement('button');
    row.className = 'account-menu-item'; row.type = 'button'; row.id = 'fxmtAdminPushRow';
    row.innerHTML = '<span class="account-menu-icon"><svg class="account-menu-line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 3-9.5 9.5"/><path d="M21 3 14 21l-2.5-8.5L3 10z"/></svg></span>' +
      '<span class="account-menu-copy"><strong>إرسال إشعار</strong>' +
      '<small>للمستخدمين المحددين أو للكل</small></span>';
    if (!insertAccountRow(row, anchor)) return;
    row.onclick = openAdminPush;
  }
  // ---- Bell sync: server notifications inside #notificationList ----
  // The platform bell only renders local events (login/setting/...)
  // plus wallet activity, so generic push title/body cannot fit it.
  // Instead we fetch the server-side record (getNotifications) and
  // render those items ourselves at the top of the list, reusing the
  // platform item classes, and add server unread to the badge count.
  var bellItems = [], bellUnread = 0, bellUser = '', bellFetching = false,
      platformUnread = 0, lastBadgeText = null, bellApplying = false,
      bellMarkTimer = null;
  function bellEsc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function bellStyles(){
    if (document.getElementById('fxmt-bell-style')) return;
    var st = document.createElement('style'); st.id = 'fxmt-bell-style';
    st.textContent =
      '.fxmt-server-notif{padding:8px 10px!important;gap:8px!important}' +
      '.fxmt-server-notif .account-notification-title{white-space:normal;text-overflow:clip;font-size:13px!important;line-height:1.35!important}' +
      '.fxmt-server-notif .account-notification-meta{display:block}' +
      '.fxmt-server-notif .account-notification-description{display:block;white-space:normal;word-break:break-word;font-size:12px!important;line-height:1.4!important;opacity:.85}' +
      '.fxmt-server-notif .fxmt-notif-date{display:block;margin-top:1px;opacity:.65;font-size:11px!important}';
    document.head.appendChild(st);
  }
  function bellIcon(type){
    return { deposit: 'fa-arrow-down', withdraw: 'fa-arrow-up',
      verification: 'fa-id-card', identity: 'fa-id-card',
      login: 'fa-right-to-bracket', security: 'fa-shield-halved',
      session: 'fa-clock', sessions: 'fa-clock',
      price: 'fa-chart-line', prices: 'fa-chart-line',
      transactions: 'fa-arrow-right-arrow-left' }[type] || 'fa-bell';
  }
  function bellDate(iso){
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('ar', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
    } catch (e) { return d.toLocaleString(); }
  }
  function bellItemHtml(n){
    var type = String(n.type || 'general').replace(/[^a-z-]/gi, '');
    return '<button class="account-notification-item fxmt-server-notif' +
      (n.read ? ' is-read' : '') + '" type="button" data-server-id="' + bellEsc(n.id) + '">' +
      '<span class="account-notification-icon ' + bellEsc(type) + '">' +
      '<i class="fa-solid ' + bellIcon(type) + '" aria-hidden="true"></i></span>' +
      '<span class="account-notification-copy">' +
      '<span class="account-notification-title">' + bellEsc(n.title) + '</span>' +
      '<span class="account-notification-meta">' +
      '<span class="account-notification-description">' + bellEsc(n.body) + '</span>' +
      '<span class="fxmt-notif-date">' + bellEsc(bellDate(n.createdAt)) + '</span>' +
      '</span></span>' +
      '<span class="account-notification-unread" aria-hidden="true"></span></button>';
  }
  function renderBell(){
    bellStyles();
    var list = document.getElementById('notificationList');
    if (!list) return;
    bellApplying = true;
    try {
      var old = list.querySelectorAll('.fxmt-server-notif');
      for (var i = 0; i < old.length; i++) old[i].remove();
      if (bellItems.length) {
        // Platform «empty» placeholder must not sit above real items.
        var empty = list.querySelector('.notification-empty');
        if (empty) empty.remove();
        var wrap = document.createElement('div');
        wrap.innerHTML = bellItems.map(bellItemHtml).join('');
        var frag = document.createDocumentFragment();
        while (wrap.firstChild) frag.appendChild(wrap.firstChild);
        list.insertBefore(frag, list.firstChild);
      }
    } finally { bellApplying = false; }
  }
  function fmtBadge(total){
    if (total > 9) return '9+';
    // Match the platform digit script (Arabic-Indic vs Latin).
    var arabicDigits = lastBadgeText && /[٠-٩]/.test(lastBadgeText);
    try {
      return new Intl.NumberFormat(arabicDigits ? 'ar' : 'en').format(total);
    } catch (e) { return String(total); }
  }
  function applyBadge(){
    var badge = document.getElementById('notificationBadge');
    if (!badge) return;
    var total = platformUnread + bellUnread;
    bellApplying = true;
    try {
      // Only write on change, or our own MutationObserver would loop.
      if (total > 0) {
        var text = fmtBadge(total);
        if (badge.textContent !== text) badge.textContent = text;
        if (badge.hidden) badge.hidden = false;
      } else if (!badge.hidden) {
        badge.hidden = true;
      }
      lastBadgeText = badge.textContent;
      var readAll = document.getElementById('notificationReadAll');
      if (readAll && readAll.hidden !== (total === 0)) readAll.hidden = total === 0;
    } finally { bellApplying = false; }
  }
  function parseBadge(text){
    var t = String(text || '').trim();
    if (!t) return 0;
    if (t.indexOf('9+') >= 0 || t.indexOf('٩+') >= 0) return 10;
    var digits = t.replace(/[٠-٩]/g, function(c){
      return String('٠١٢٣٤٥٦٧٨٩'.indexOf(c));
    }).replace(/[^0-9]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }
  // Platform re-renders wipe our items and reset the badge; reconcile
  // after any mutation that was not ours.
  var bellReconcileQueued = false;
  function reconcileBell(){
    if (bellApplying || bellReconcileQueued) return;
    bellReconcileQueued = true;
    setTimeout(function(){
      bellReconcileQueued = false;
      var badge = document.getElementById('notificationBadge');
      if (badge && badge.textContent !== lastBadgeText) {
        // Platform wrote its own count: remember it, then re-add ours.
        platformUnread = badge.hidden ? 0 : parseBadge(badge.textContent);
      }
      var list = document.getElementById('notificationList');
      if (list) {
        // Platform unread = its own unread items in the list (more
        // reliable than parsing badge text, which can coincide).
        var platformItems = list.querySelectorAll(
          '.account-notification-item:not(.fxmt-server-notif)');
        if (platformItems.length || list.querySelector('.notification-empty')) {
          platformUnread = list.querySelectorAll(
            '.account-notification-item:not(.fxmt-server-notif):not(.is-read)').length;
        }
        var ours = list.querySelectorAll('.fxmt-server-notif').length;
        var emptyShown = !!list.querySelector('.notification-empty');
        if (ours !== bellItems.length || (bellItems.length && emptyShown)) renderBell();
      }
      applyBadge();
    }, 0);
  }
  function observeBell(){
    var list = document.getElementById('notificationList');
    var badge = document.getElementById('notificationBadge');
    if (!list || !badge || list.__fxmtBellObserved) return;
    list.__fxmtBellObserved = true;
    try {
      var mo = new MutationObserver(reconcileBell);
      mo.observe(list, { childList: true });
      mo.observe(badge, { childList: true, characterData: true, subtree: true,
        attributes: true, attributeFilter: ['hidden'] });
      var readAll = document.getElementById('notificationReadAll');
      if (readAll) mo.observe(readAll, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) {}
  }
  function bellPayload(action, extra){
    var u = currentUser();
    var body = { action: action, userId: String(u.id || ''),
      username: u.username, email: u.email,
      sessionToken: lsGet('fxmt-auth-session-v1') };
    if (extra) for (var k in extra) body[k] = extra[k];
    return body;
  }
  function fetchBell(){
    if (!loggedIn() || bellFetching) return Promise.resolve();
    var u = currentUser();
    var who = String(u.username || u.email || u.id || '').toLowerCase();
    if (who !== bellUser) { bellUser = who; bellItems = []; bellUnread = 0; }
    bellFetching = true;
    return fetchRetry(bellPayload('getNotifications'), null, 2, 30000)
      .then(function(res){
        bellFetching = false;
        if (!res || !res.success || !Array.isArray(res.notifications)) return;
        var seen = {}, items = [];
        res.notifications.forEach(function(n){
          if (!n || !n.id || seen[n.id]) return;
          seen[n.id] = true; try{if((JSON.parse(localStorage.getItem('fxmt-read-ids')||'[]')).indexOf(n.id)>=0)n.read=true}catch(e){} items.push(n);
        });
        bellItems = items;
        bellUnread = items.filter(function(n){ return !n.read; }).length;
        observeBell(); renderBell(); applyBadge(); updateCenterBadge(); reconcileBell();
      })
      .catch(function(){ bellFetching = false; });
  }
  function markBellRead(ids){
    if (!loggedIn() || !bellUnread) return;
    var changed = false;
    bellItems.forEach(function(n){
      if (!n.read && (!ids || ids.indexOf(n.id) >= 0)) { n.read = true; changed = true; try{var r=JSON.parse(localStorage.getItem('fxmt-read-ids')||'[]'); if(r.indexOf(n.id)<0)r.push(n.id); localStorage.setItem('fxmt-read-ids',JSON.stringify(r.slice(-200)))}catch(e){} }
    });
    if (!changed) return;
    bellUnread = bellItems.filter(function(n){ return !n.read; }).length;
    renderBell(); applyBadge(); updateCenterBadge();
    fetchRetry(bellPayload('markNotificationsRead',
      ids ? { ids: ids } : { all: true }), null, 2, 30000).catch(function(){});
  }

  // ---- Notification center (مركز الإشعارات) in Account ----
  var centerFilter = 'all', centerOpenId = '';
  function centerStyles(){
    if (document.getElementById('fxmt-center-style')) return;
    var st = document.createElement('style'); st.id = 'fxmt-center-style';
    st.textContent =
      '#fxmt-center{position:fixed;inset:0;z-index:2147483646;direction:rtl;background:#150a24;animation:fxmtPageIn .22s ease-out}' +
      '@keyframes fxmtPageIn{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}' +
      '#fxmt-center .sheet{width:100%;height:100dvh;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;color:#fff7ff;background:linear-gradient(180deg,#1d102f,#150a24)}' +
      '#fxmt-center .top{flex:0 0 auto;background:rgba(29,16,47,.96);border-bottom:1px solid rgba(218,139,255,.16);padding:calc(env(safe-area-inset-top) + 10px) 16px 4px}' +
      '#fxmt-center .head{display:flex;align-items:center;gap:10px;min-height:44px}' +
      '#fxmt-center h2{margin:0;font-size:20px;font-weight:900;flex:1;letter-spacing:-.2px}' +
      '#fxmt-center .x{flex:0 0 44px;width:44px;height:44px;border-radius:50%;border:1px solid rgba(218,139,255,.38);background:linear-gradient(145deg,rgba(139,61,255,.32),rgba(233,63,216,.16));color:#f3d9ff;box-shadow:0 4px 14px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s ease,background .12s ease}#fxmt-center .x:active{transform:scale(.92)}#fxmt-center .x svg{display:block}' +
      '#fxmt-center .readall{border:0;background:none;color:#e9b8ff;font-weight:800;font-size:13px;font-family:inherit}' +
      '#fxmt-center .chips{display:flex;gap:7px;overflow-x:auto;padding:10px 0 10px;scrollbar-width:none}' +
      '#fxmt-center .chip{flex:0 0 auto;border:1px solid rgba(218,139,255,.35);background:rgba(255,255,255,.06);color:inherit;border-radius:999px;padding:6px 13px;font-size:12.5px;font-weight:800;font-family:inherit}' +
      '#fxmt-center .chip.on{background:linear-gradient(135deg,#8b3dff,#e93fd8);border-color:transparent;color:#fff}' +
      '#fxmt-center .list{overflow-y:auto;padding:14px 16px calc(20px + env(safe-area-inset-bottom));flex:1 1 auto;min-height:0;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}' +
      '#fxmt-center .item{width:100%;text-align:right;display:flex;gap:12px;padding:14px;border:1px solid rgba(218,139,255,.18);background:rgba(255,255,255,.045);color:inherit;border-radius:18px;margin-bottom:9px;font-family:inherit;box-sizing:border-box}' +
      '#fxmt-center .item.unread{border-color:rgba(233,63,216,.55)}' +
      '#fxmt-center .ic{flex:0 0 40px;width:40px;height:40px;border-radius:13px;display:flex;align-items:center;justify-content:center;background:rgba(139,61,255,.22);color:#e9b8ff}' +
      '#fxmt-center .copy{flex:1;min-width:0}' +
      '#fxmt-center .t{font-weight:900;font-size:14px;line-height:1.4}' +
      '#fxmt-center .b{font-size:13px;line-height:1.55;opacity:.86;word-break:break-word;margin-top:2px}' +
      '#fxmt-center .d{font-size:11.5px;opacity:.6;margin-top:4px}' +
      '#fxmt-center .dot{flex:0 0 9px;width:9px;height:9px;border-radius:50%;background:#e93fd8;margin-top:6px}' +
      '#fxmt-center .detail{margin-top:10px;padding-top:10px;border-top:1px dashed rgba(218,139,255,.3)}' +
      '#fxmt-center .linkbtn{display:inline-block;margin-top:9px;color:#7cc4ff;font-weight:800;font-size:13.5px;text-decoration:underline;text-underline-offset:3px;word-break:break-all}' +
      '#fxmt-center .empty{text-align:center;opacity:.65;padding:34px 0;font-size:14px}' +
      'html[data-assets-theme="light"] #fxmt-center{background:#f6f7f9}' +
      'html[data-assets-theme="light"] #fxmt-center .sheet{color:#111;background:#f6f7f9}' +
      'html[data-assets-theme="light"] #fxmt-center .top{background:#fff;border-bottom-color:#eceef0}' +
      'html[data-assets-theme="light"] #fxmt-center .x{border-color:#dbe6ff;background:linear-gradient(145deg,#eef3ff,#e2ebff);color:#0147ff;box-shadow:0 3px 10px rgba(1,71,255,.13),inset 0 1px 0 #fff}' +
      'html[data-assets-theme="light"] #fxmt-center .readall{color:#0147ff}' +
      'html[data-assets-theme="light"] #fxmt-center .chip{border-color:#e3e6ea;background:#f2f4f3}' +
      'html[data-assets-theme="light"] #fxmt-center .chip.on{background:#0147ff;color:#fff;border-color:transparent}' +
      'html[data-assets-theme="light"] #fxmt-center .item{border-color:#eceef0;background:#fff;box-shadow:0 2px 10px rgba(15,23,42,.05)}' +
      'html[data-assets-theme="light"] #fxmt-center .item.unread{border-color:#bcd2ff;background:#f4f8ff}' +
      'html[data-assets-theme="light"] #fxmt-center .ic{background:#eef3ff;color:#0147ff}' +
      'html[data-assets-theme="light"] #fxmt-center .dot{background:#0147ff}' +
      'html[data-assets-theme="light"] #fxmt-center .detail{border-top-color:#e3e6ea}' +
      'html[data-assets-theme="light"] #fxmt-center .linkbtn{color:#0147ff}' +
      '#fxmtCenterBadge{background:#e93fd8;color:#fff;border-radius:999px;min-width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;padding:0 6px}' +
      'html[data-assets-theme="light"] #fxmtCenterBadge{background:#0147ff}';
    document.head.appendChild(st);
  }
  function centerTypeLabel(type){
    return { deposit:'إيداع', withdraw:'سحب', transfer:'تحويل داخلي',
      transactions:'معاملة', verification:'توثيق', identity:'توثيق',
      login:'تسجيل دخول', security:'أمان', session:'جلسة تزامن',
      sessions:'جلسة تزامن', price:'تنبيه سعر', prices:'تنبيه سعر' }[type] || 'إشعار عام';
  }
  function centerGroup(type){
    if (['deposit','withdraw','transfer','transactions'].indexOf(type) >= 0) return 'transactions';
    if (['price','prices'].indexOf(type) >= 0) return 'prices';
    if (['session','sessions'].indexOf(type) >= 0) return 'sessions';
    return 'general';
  }
  function safeNotifLink(link){
    var l = String(link || '').trim();
    if (l.indexOf('https://') === 0 && l.length > 8 && l.indexOf(' ') < 0) return l;
    if (['fxmt://Home','fxmt://Markets','fxmt://Assets','fxmt://Sync','fxmt://Account'].indexOf(l) >= 0) return l;
    return '';
  }
  function openNotifLink(link){
    var l = safeNotifLink(link);
    if (!l) return;
    if (l.indexOf('fxmt://') === 0) {
      closeNotificationCenter();
      var nav = l.slice(7);
      var el = document.querySelector('[data-nav="' + nav + '"]');
      if (el) el.click();
      return;
    }
    var Browser = Cap.Plugins && Cap.Plugins.Browser;
    if (Browser && Browser.open) Browser.open({ url: l }).catch(function(){});
    else window.open(l, '_blank');
  }
  function centerLinkLabel(link){
    var names = { 'fxmt://Home':'الرئيسية', 'fxmt://Markets':'الأسواق',
      'fxmt://Assets':'الأصول', 'fxmt://Sync':'التزامن', 'fxmt://Account':'الحساب' };
    return names[link] ? 'فتح قسم ' + names[link] : link;
  }
  function linkifyBody(text){
    return bellEsc(text).replace(/https:\\/\\/[^\\s<]+/g, function(u){
      var trail = '';
      while (/[.,;:!?)]$/.test(u)) { trail = u.slice(-1) + trail; u = u.slice(0, -1); }
      var l = safeNotifLink(u.replace(/&amp;/g, '&'));
      return l ? '<span class="linkbtn" data-link="' + bellEsc(l) + '">' + u + '</span>' + trail : u + trail;
    });
  }
  function renderCenter(){
    var box = document.getElementById('fxmt-center');
    if (!box) return;
    var filters = [['all','الكل'],['unread','غير المقروء'],
      ['transactions','معاملات'],['prices','أسعار'],
      ['sessions','جلسات'],['general','عام']];
    var items = bellItems.filter(function(n){
      if (centerFilter === 'all') return true;
      if (centerFilter === 'unread') return !n.read;
      return centerGroup(String(n.type || 'general')) === centerFilter;
    });
    var html = '<div class="sheet"><div class="top"><div class="head">' +
      '<button class="x" data-act="close" aria-label="رجوع"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9.5 4.5 16.5 12l-7 7.5" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>مركز الإشعارات</h2>' +
      (bellUnread ? '<button class="readall" data-act="readall">قراءة الكل</button>' : '') +
      '</div>' +
      '<div class="chips">' + filters.map(function(f){
        return '<button class="chip' + (centerFilter === f[0] ? ' on' : '') +
          '" data-filter="' + f[0] + '">' + f[1] + '</button>';
      }).join('') + '</div></div><div class="list">';
    if (!items.length) html += '<div class="empty">لا توجد إشعارات هنا بعد</div>';
    html += items.map(function(n){
      var type = String(n.type || 'general');
      var open = centerOpenId && String(n.id) === centerOpenId;
      var link = safeNotifLink(n.link);
      return '<button class="item' + (n.read ? '' : ' unread') + '" data-id="' +
        bellEsc(n.id) + '"><span class="ic"><i class="fa-solid ' + bellIcon(type) +
        '"></i></span><span class="copy"><span class="t">' + bellEsc(n.title) +
        '</span><span class="b" style="display:block">' + bellEsc(n.body) + '</span>' +
        '<span class="d" style="display:block">' + bellEsc(centerTypeLabel(type)) +
        ' · ' + bellEsc(bellDate(n.createdAt)) + '</span>' +
        (open ? '<span class="detail" style="display:block"><span class="b" style="display:block">' +
          linkifyBody(n.body) + '</span><span class="d" style="display:block">' +
          bellEsc(bellDate(n.createdAt)) + '</span>' +
          (link ? '<span class="linkbtn" data-link="' + bellEsc(link) + '">' + bellEsc(centerLinkLabel(link)) + '</span>' : '') +
          '</span>' : '') +
        '</span>' + (n.read ? '' : '<span class="dot"></span>') + '</button>';
    }).join('');
    box.innerHTML = html + '</div></div>';
  }
  function closeNotificationCenter(){
    var box = document.getElementById('fxmt-center');
    if (box) box.remove();
    centerOpenId = '';
  }
  function openNotificationCenter(eventId, data){
    // Close the platform bell panel first so the center opens on top.
    var pop = document.getElementById('notificationPopover');
    if (pop && !pop.hidden) pop.hidden = true;
    var bellBtn = document.getElementById('notificationButton');
    if (bellBtn) { bellBtn.setAttribute('aria-expanded', 'false'); bellBtn.classList.remove('is-active'); }
    centerStyles();
    var box = document.getElementById('fxmt-center');
    if (!box) {
      box = document.createElement('div'); box.id = 'fxmt-center';
      document.body.appendChild(box);
      box.addEventListener('click', function(e){
        if (e.target === box) { closeNotificationCenter(); return; }
        var linkEl = e.target.closest && e.target.closest('[data-link]');
        if (linkEl) { e.stopPropagation(); openNotifLink(linkEl.getAttribute('data-link')); return; }
        var act = e.target.closest && e.target.closest('[data-act]');
        if (act) {
          if (act.getAttribute('data-act') === 'close') closeNotificationCenter();
          else { markBellRead(null); setTimeout(renderCenter, 50); }
          return;
        }
        var chip = e.target.closest && e.target.closest('[data-filter]');
        if (chip) { centerFilter = chip.getAttribute('data-filter'); renderCenter(); return; }
        var item = e.target.closest && e.target.closest('.item');
        if (item) {
          var id = item.getAttribute('data-id');
          centerOpenId = centerOpenId === id ? '' : id;
          if (centerOpenId) markBellRead([id]);
          renderCenter();
        }
      });
    }
    centerFilter = 'all';
    centerOpenId = eventId ? String(eventId) : '';
    renderCenter();
    fetchBell().then(function(){
      if (centerOpenId && !bellItems.some(function(n){
          return String(n.id) === centerOpenId; }) && data && (data.title || data.body)) {
        bellItems.unshift({ id: centerOpenId, title: data.title || 'FXMT Global',
          body: data.body || '', type: data.type || data.channel || 'general',
          createdAt: new Date().toISOString(), read: false,
          link: safeNotifLink(data.link) });
      }
      if (centerOpenId) markBellRead([centerOpenId]);
      renderCenter();
    });
  }
  function addCenterRow(){
    var existing = document.getElementById('fxmtCenterRow');
    if (existing) {
      insertAccountRow(existing, accountAnchor());
      updateCenterBadge(); return;
    }
    var anchor = accountAnchor();
    if (!anchor && !accountMenuList()) return;
    centerStyles();
    var row = document.createElement('button');
    row.className = 'account-menu-item'; row.type = 'button'; row.id = 'fxmtCenterRow';
    row.innerHTML = '<span class="account-menu-icon"><svg class="account-menu-line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13h5l2 3h4l2-3h5"/><path d="M5 5h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/></svg></span>' +
      '<span class="account-menu-copy"><strong>مركز الإشعارات</strong>' +
      '<small>كل إشعاراتك وتفاصيلها</small></span>' +
      '<span id="fxmtCenterBadge" hidden></span>';
    if (!insertAccountRow(row, anchor)) return;
    row.onclick = function(){ openNotificationCenter('', null); };
    updateCenterBadge();
  }
  function updateCenterBadge(){
    var b = document.getElementById('fxmtCenterBadge');
    if (!b) return;
    b.hidden = !bellUnread;
    b.textContent = bellUnread > 9 ? '9+' : String(bellUnread);
  }
  function bellBoot(){
    observeBell();
    if (loggedIn()) fetchBell();
  }
  // Opening the bell refreshes, then marks server items read after a
  // short delay so unread dots are visible first; «قراءة الكل» and
  // tapping an item mark read immediately.
  document.addEventListener('click', function(e){
    if (!e.target || !e.target.closest) return;
    if (e.target.closest('#notificationButton')) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); fetchBell(); openNotificationCenter(null,null);
    } else if (e.target.closest('#notificationReadAll')) {
      markBellRead(null);
    } else {
      var item = e.target.closest('.fxmt-server-notif');
      if (item) openNotificationCenter(item.getAttribute('data-server-id'), null);
    }
  }, true);
  setInterval(function(){
    if (loggedIn()) fetchBell();
    else if (bellItems.length || bellUnread) {
      bellItems = []; bellUnread = 0; bellUser = '';
      renderBell(); applyBadge();
    }
  }, 60000);
  var ensuringRows = false;
  function ensureAccountRows(){
    if (ensuringRows) return;
    ensuringRows = true;
    try {
      // Order after «تحميل التطبيق»: center, notifications toggle, admin send.
      try { addCenterRow(); } catch (e) {}
      try { addSettingsRow(); } catch (e) {}
      try { addAdminRow(); } catch (e) {}
    } finally { ensuringRows = false; }
  }
  function boot(){
    ensureAccountRows();
    try { ensurePermissionAndRegister(); } catch (e) {}
    try { bellBoot(); } catch (e) {}
    // Platform may rerender the account drawer (login, theme, language):
    // re-insert rows immediately instead of waiting for the heartbeat.
    if (window.MutationObserver && document.body) {
      var rowTimer = null;
      new MutationObserver(function(){
        if (ensuringRows) return;
        if (document.getElementById('fxmtCenterRow') &&
            document.getElementById('fxmtPushToggle') &&
            (!isAdminDevice() || document.getElementById('fxmtAdminPushRow'))) return;
        clearTimeout(rowTimer);
        rowTimer = setTimeout(ensureAccountRows, 60);
      }).observe(document.body, { childList: true, subtree: true });
    }
    document.addEventListener('click', function(){
      setTimeout(ensureAccountRows, 80);
      setTimeout(ensureAccountRows, 450);
    }, true);
    setInterval(ensureAccountRows, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  // v2.4.2: keep the device registered for the whole session, not just the
  // first 5 minutes: login may happen later, the token may rotate,
  // and the server row's last-seen/app-version feed the diagnostics.
  // sendToken throttles itself (30 min unless user/token changed).
  function heartbeat(){
    ensureAccountRows();
    ensurePermissionAndRegister();
    if (loggedIn()) {
      var bellWho = String(currentUser().username || currentUser().email || currentUser().id || '').toLowerCase();
      if (bellWho && bellWho !== bellUser) fetchBell();
    }
    var token = lsGet(TOKEN_KEY);
    if (token && enabled()) sendToken(token);
  }
  setInterval(heartbeat, 30000);
  document.addEventListener('visibilitychange', function(){
    if (!document.hidden) heartbeat();
  });
})();
</script>
<script id="fxmt-android-camera">
(function(){
  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;
  var Camera = Cap.Plugins && Cap.Plugins.Camera;
  function toast(msg){
    var t = document.getElementById('fxmt-exit-toast');
    if (!t){ t = document.createElement('div'); t.id='fxmt-exit-toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function(){ t.classList.remove('show'); }, 3200);
  }
  function feedFile(input, file){
    try {
      var dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
    } catch (e) {
      toast('تعذر إرفاق الصورة، جرّب الاختيار من المعرض');
      return;
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function takePhoto(input){
    if (!Camera || !Camera.getPhoto) { input.click(); return; }
    Camera.getPhoto({
      quality: 85,
      allowEditing: false,
      correctOrientation: true,
      resultType: 'base64',
      source: 'CAMERA'
    }).then(function(photo){
      if (!photo || !photo.base64String) { toast('تعذر التقاط الصورة، حاول مرة أخرى'); return; }
      var fmt = (photo.format || 'jpeg').toLowerCase();
      var mime = fmt === 'png' ? 'image/png' : 'image/jpeg';
      var ext = fmt === 'png' ? 'png' : 'jpg';
      var bin = atob(photo.base64String);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var name = (input.id === 'ivBackImage' ? 'identity-back-' : 'identity-front-') + Date.now() + '.' + ext;
      feedFile(input, new File([bytes], name, { type: mime }));
    }).catch(function(err){
      var msg = String((err && err.message) || err || '');
      if (/cancel/i.test(msg)) toast('تم إلغاء التقاط الصورة');
      else if (/permission|denied/i.test(msg)) toast('لم يتم منح إذن الكاميرا، فعّله من إعدادات التطبيق');
      else toast('تعذر فتح الكاميرا، جرّب الاختيار من المعرض');
    });
  }
  function showChooser(input){
    var old = document.getElementById('fxmt-photo');
    if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'fxmt-photo';
    wrap.innerHTML =
      '<div class="card" role="dialog" aria-modal="true">' +
      '<h2>إرفاق صورة الهوية</h2>' +
      '<p class="sub">اختر طريقة إضافة الصورة</p>' +
      '<button type="button" class="cam">📷 التقاط صورة</button>' +
      '<button type="button" class="gal">🖼️ اختيار من المعرض</button>' +
      '<button type="button" class="cancel">إلغاء</button>' +
      '</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function(e){ if (e.target === wrap) wrap.remove(); });
    wrap.querySelector('.cancel').onclick = function(){ wrap.remove(); };
    wrap.querySelector('.gal').onclick = function(){ wrap.remove(); input.click(); };
    wrap.querySelector('.cam').onclick = function(){ wrap.remove(); takePhoto(input); };
  }
  // Verification labels would otherwise open the gallery only (the file
  // inputs have no capture attribute); offer camera or gallery instead.
  // The gallery path and the platform change-handler stay untouched.

  // Real flag icon images, exactly one per country. The platform puts a
  // flag emoji in each slot; on some Android fonts it renders as stacked
  // letters, and appending an <img> beside it showed both. Replace the
  // slot content entirely; if the image cannot load (offline), fall back
  // to the two-letter country code as plain text.
  function setFlag(slot, code){
    if (!slot) return;
    code = String(code || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return;
    var img = slot.querySelector('img.fxmt-flag-img');
    if (slot.getAttribute('data-fxmt-flag') === code && img) return;
    slot.setAttribute('data-fxmt-flag', code);
    slot.textContent = '';
    img = document.createElement('img');
    img.className = 'fxmt-flag-img';
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.onerror = function(){
      if (slot.getAttribute('data-fxmt-flag') !== code) return;
      slot.textContent = code;
      slot.classList.add('fxmt-flag-code');
    };
    img.src = 'https://flagcdn.com/w80/' + code.toLowerCase() + '.png';
    slot.classList.remove('fxmt-flag-code');
    slot.appendChild(img);
  }
  function decorateFlags(){
    document.querySelectorAll('#identityVerificationLayer .iv-country-option').forEach(function(opt){
      setFlag(opt.querySelector('.iv-country-option-flag'), opt.getAttribute('data-code'));
    });
    var codeEl = document.getElementById('ivCountryCode');
    var code = codeEl ? codeEl.textContent.trim() : '';
    var trigger = document.getElementById('ivCountryFlag');
    if (/^[A-Za-z]{2}$/.test(code)) setFlag(trigger, code);
    else if (trigger && trigger.getAttribute('data-fxmt-flag')) {
      trigger.removeAttribute('data-fxmt-flag');
      trigger.classList.remove('fxmt-flag-code');
      trigger.textContent = '\uD83C\uDF10';
    }
  }
  var layer = document.getElementById('identityVerificationLayer');
  if (layer && window.MutationObserver) {
    new MutationObserver(function(){ decorateFlags(); })
      .observe(layer, { childList: true, subtree: true, characterData: true });
  }
  decorateFlags();
  document.addEventListener('click', function(e){
    var label = e.target && e.target.closest &&
      e.target.closest('label[for="ivFrontImage"], label[for="ivBackImage"]');
    if (!label) return;
    var input = document.getElementById(label.getAttribute('for'));
    if (!input) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    showChooser(input);
  }, true);
})();
</script>
`;
// Fail the build if any injected script has a syntax error: a single
// bad escape inside this template literal once silently killed the
// whole push script (rows/center/bell vanished) in a published APK.
for (const m of (startup + inject).matchAll(/<script id="(fxmt-[^"]+)">([\s\S]*?)<\/script>/g)) {
  try { new Function(m[2]); }
  catch (e) { throw new Error(`Injected script ${m[1]} has a syntax error: ${e.message}`); }
}
html = html.replace(/<body[^>]*>/i,function(m){return m+startup}); html = html.replace(/<div[^>]*id="launchSplash"[\s\S]*?<\/div>\s*<\/div>/,""); html = html.replace("</head>",'<style>#launchSplash{display:none!important}</style></head>');
html = html.includes("</body>") ? html.replace("</body>", inject + "</body>") : html + inject;
await writeFile(join(www, "platform.html"), html);
const startupPage = `<!doctype html><html lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>FXMT Global</title><style>html,body{margin:0;height:100%;background:#fff}body{display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}img{width:155px;border:3px solid #0147ff;border-radius:24%}.name{margin-top:38px;font-size:27px;font-weight:700;color:#000}.dots{position:absolute;left:50%;bottom:15vh;transform:translateX(-50%);display:flex;gap:16px}.dots span{width:14px;height:14px;border-radius:50%;background:#0147ff;animation:b 1.1s ease-in-out infinite}.dots span:nth-child(3){background:#93c5fd}.dots span:nth-child(2){background:#3b82f6;animation-delay:.15s}.dots span:nth-child(3){animation-delay:.3s}@keyframes b{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}} body.dark{background:#11091e}body.dark .name{color:#fff}body.dark .dots span{background:#d946ef}body.dark .dots span:nth-child(2){background:#c084fc}body.dark .dots span:nth-child(3){background:#e9d5ff}</style></head><body><img src="${startupIcon}" alt=""><div class="name">FXMT Global</div><iframe src="platform.html" style="position:absolute;width:1px;height:1px;opacity:0;border:0"></iframe><div class="dots"><span></span><span></span><span></span></div><script>try{var _v=null;for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf("fxmtAssetsTheme")===0){var val=localStorage.getItem(k);if(val==="light"||val==="dark")_v=val}}if(_v==="dark"||(!_v&&matchMedia("(prefers-color-scheme: dark)").matches))document.body.classList.add("dark")}catch(e){} try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf("fxmtAssetsTheme")===0)localStorage.setItem("fxmt-theme-backup:"+k,localStorage.getItem(k))}}catch(e){} setTimeout(function(){location.replace("platform.html")},6000);</script></body></html>`;
await writeFile(indexPath, startupPage);
console.log("injected Android safe-area + back-button fixes into www/index.html");
