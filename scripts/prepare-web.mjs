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
{
  // Pin the platform file to an exact main commit for transition
  // builds; fail closed instead of silently bundling a stale copy.
  const mainRef = process.env.FXMT_MAIN_INDEX_REF || "";
  if (!/^[0-9a-f]{40}$/.test(mainRef)) {
    throw new Error("FXMT_MAIN_INDEX_REF must be a full 40-char main commit SHA");
  }
  const r = await fetch(
    "https://raw.githubusercontent.com/compsaan/FXMTGlobal/" + mainRef + "/index.html");
  if (!r.ok) throw new Error("pinned main index.html fetch failed: " + r.status);
  const m = await r.text();
  if (m.length <= 1000000) throw new Error("pinned main index.html suspiciously small");
  html = m;
}
const appVersion = JSON.parse(
  await readFile(join(root, "package.json"), "utf8"),
).version;
const startupIcon = "data:image/png;base64," +
  (await readFile(join(root, "fxmt-192.png"))).toString("base64");
const startup = `
<div id="fxmt-startup" aria-hidden="true">
  <div class="fxmt-startup-icon"><img src="${startupIcon}" alt=""></div>
  <div class="fxmt-startup-name">FXMT Global</div>
  <div class="fxmt-startup-dots"><span></span><span></span><span></span></div>
</div>
<style id="fxmt-startup-style">
  #fxmt-startup{position:fixed;inset:0;z-index:2147483646;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:opacity .35s ease;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  #fxmt-startup.dark{background:#11091e}
  #fxmt-startup.hide{opacity:0;pointer-events:none}
  .fxmt-startup-icon{width:155px;height:155px;border:3px solid #0147ff;border-radius:24%;overflow:hidden;box-sizing:border-box}#fxmt-startup img{width:100%;height:100%;display:block;object-fit:cover;transform:scale(1.24)}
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
    var iv=setInterval(function(){try{var u=localStorage.getItem('fxmt-current-user-v1');var w=document.body&&document.body.innerText.indexOf('إنشاء حساب')>-1;if(!u||!w){clearInterval(iv);hide()}}catch(e){clearInterval(iv);hide()}},300); setTimeout(function(){clearInterval(iv);hide()},5000);
  })();
</script>`;
const inject = `<script id="fxmt-back-stack-registry">// Fallback only: the new platform defines __fxmtBackStack early with
// this same interface (push/ensure/remove/clear/has/pop/ids, optional
// validator as 3rd arg); when present it is kept untouched. pop()
// drops stale entries (validator false/throwing) and returns true
// only when a live top layer actually handled the back press.
window.__fxmtBackStack=window.__fxmtBackStack||(function(){
  var st=[];
  function normValidator(fn,validator){
    if(typeof validator==='function')return validator;
    if(validator&&typeof validator==='object'){
      if(typeof validator.validator==='function')return validator.validator;
      if(typeof validator.isValid==='function')return validator.isValid;
      if(typeof validator.valid==='function')return validator.valid;
    }
    if(fn&&typeof fn.validator==='function')return fn.validator;
    return null;
  }
  function valid(e){
    if(!e||typeof e.fn!=='function')return false;
    if(!e.validator)return true;
    try{return !!e.validator();}catch(_){return false;}
  }
  function prune(){st=st.filter(valid);}
  var api={
    push:function(id,fn,validator){
      api.remove(id);
      st.push({id:id,fn:fn,validator:normValidator(fn,validator)});
    },
    ensure:function(id,fn,validator){
      for(var i=0;i<st.length;i++){
        if(st[i].id===id){
          st[i].fn=fn;
          var v=normValidator(fn,validator);
          if(v)st[i].validator=v;
          return false;
        }
      }
      st.push({id:id,fn:fn,validator:normValidator(fn,validator)});
      return true;
    },
    remove:function(id){st=st.filter(function(e){return e.id!==id;});},
    clear:function(id){
      if(id===undefined||id===null)st=[];
      else api.remove(id);
    },
    has:function(){prune();return st.length>0;},
    pop:function(){
      while(st.length){
        var e=st.pop();
        if(!valid(e))continue;
        try{e.fn();}catch(_){}
        return true;
      }
      return false;
    },
    ids:function(){prune();return st.map(function(e){return e.id;});}
  };
  return api;
})();</script><style>#launchSplash{display:none!important}</style><script>try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('fxmt-theme-backup:')===0||k.indexOf('fxmt-account-backup:')===0){var o=k.slice(19);if(!localStorage.getItem(o))localStorage.setItem(o,localStorage.getItem(k))}}}catch(e){}</script>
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
  /* Approved horizontal cards (2026-12-16): wide/short, centered, all
     three states same place and size so transitions never jump. */
  #fxmt-update,#fxmt-dl{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,2,12,.62);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:fxmt-fade .25s ease both;transition:opacity .2s}
  #fxmt-update.closing,#fxmt-dl.closing{opacity:0}
  #fxmt-update .card,#fxmt-dl .card{width:100%;max-width:340px;min-height:214px;box-sizing:border-box;display:flex;flex-direction:column;text-align:start;color:#fff7ff;padding:18px;border-radius:24px;background:#1d102f;border:1px solid rgba(218,139,255,.3);box-shadow:0 24px 56px rgba(0,0,0,.55);animation:fxmt-pop .35s cubic-bezier(.2,.9,.3,1.1) both}
  #fxmt-update .head,#fxmt-dl .head{display:flex;align-items:center;gap:12px}
  #fxmt-update .headtx,#fxmt-dl .headtx{min-width:0}
  #fxmt-update .iconwrap,#fxmt-dl .iconwrap{flex:none;width:40px;height:40px;border-radius:12px;overflow:hidden;border:2px solid #0147ff;box-sizing:border-box}
  #fxmt-update .iconwrap img,#fxmt-dl .iconwrap img{width:100%;height:100%;display:block;object-fit:cover;transform:scale(1.24)}
  #fxmt-update .badge{display:block;font-size:12px;font-weight:800;color:#f178dc;line-height:1.35}
  #fxmt-update h2,#fxmt-dl h2{margin:1px 0 0;font-size:17px;font-weight:900;line-height:1.3;color:#fff7ff}
  #fxmt-update .sub,#fxmt-dl .sub{margin:10px 0 0;font-size:12.5px;line-height:1.55;color:#c6aed8}
  #fxmt-dl .head .sub{margin-top:2px}
  #fxmt-update .vers{display:flex;align-items:center;justify-content:center;gap:10px;margin:16px 0 2px}
  #fxmt-update .vbox{display:flex;align-items:center;justify-content:center;gap:6px;min-width:104px;box-sizing:border-box;padding:9px 14px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(218,139,255,.22)}
  #fxmt-update .vbox.new{background:rgba(183,92,255,.14);border:1px solid rgba(183,92,255,.55)}
  #fxmt-update .vbox small{font-size:11.5px;font-weight:700;color:#c6aed8;white-space:nowrap}
  #fxmt-update .vbox.new small{color:#f178dc}
  #fxmt-update .vbox b{font-size:15px;font-weight:900;color:#e8dcf5;direction:ltr;white-space:nowrap}
  #fxmt-update .vbox.new b{color:#fff}
  #fxmt-update .varrow{flex:none;width:26px;height:26px;border-radius:50%;background:#b75cff;display:flex;align-items:center;justify-content:center}
  #fxmt-update .varrow svg{width:13px;height:13px}
  #fxmt-update[dir="ltr"] .varrow svg{transform:scaleX(-1)}
  #fxmt-update .row,#fxmt-dl .row{display:flex;gap:10px;margin-top:auto;padding-top:16px}
  #fxmt-update button,#fxmt-dl button{border:0;cursor:pointer;font-family:inherit;transition:transform .15s;text-align:center}
  #fxmt-update button:active,#fxmt-dl button:active{transform:scale(.97)}
  #fxmt-update .dl,#fxmt-dl .main{flex:1.4;display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:10px 8px;border-radius:14px;font-size:14.5px;font-weight:900;line-height:1.25;color:#fff;background:linear-gradient(125deg,#b75cff,#9355e8);box-shadow:0 10px 24px rgba(147,85,232,.4)}
  #fxmt-update .later,#fxmt-dl .ghost{flex:1;display:flex;align-items:center;justify-content:center;min-height:44px;padding:10px 8px;border-radius:14px;font-size:14px;font-weight:700;line-height:1.25;color:#e8dcf5;background:rgba(255,255,255,.06);border:1px solid rgba(218,139,255,.28)}
  #fxmt-dl .bar{position:relative;height:8px;margin:16px 0 10px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden}
  #fxmt-dl .fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#9355e8,#f178dc);transition:width .25s ease}
  #fxmt-dl .bar.indet .fill{width:38%!important;animation:fxmt-indet 1.15s ease-in-out infinite}
  #fxmt-dl .stats{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:4px 8px;text-align:center}
  #fxmt-dl .pct{font-size:16px;font-weight:900;direction:ltr;color:#fff7ff;line-height:1.2}
  #fxmt-dl .mb{font-size:12.5px;color:#c6aed8;unicode-bidi:plaintext}
  #fxmt-dl .alt{display:block;width:100%;margin-top:12px;padding:5px;font-size:13px;font-weight:700;color:#f178dc;background:none;text-decoration:underline}
  /* Light mode: clean platform light palette, solid blue accent. */
  html[data-assets-theme="light"] #fxmt-update,html[data-assets-theme="light"] #fxmt-dl{background:rgba(15,23,42,.45)}
  html[data-assets-theme="light"] #fxmt-update .card,html[data-assets-theme="light"] #fxmt-dl .card{color:#111;background:#fff;border:1px solid #eceef0;box-shadow:0 24px 56px rgba(15,23,42,.22)}
  html[data-assets-theme="light"] #fxmt-update .iconwrap,html[data-assets-theme="light"] #fxmt-dl .iconwrap{border:2px solid #0147ff}
  html[data-assets-theme="light"] #fxmt-update .badge{color:#0147ff}
  html[data-assets-theme="light"] #fxmt-update h2,html[data-assets-theme="light"] #fxmt-dl h2{color:#111}
  html[data-assets-theme="light"] #fxmt-update .sub,html[data-assets-theme="light"] #fxmt-dl .sub{color:#777}
  html[data-assets-theme="light"] #fxmt-update .vbox{background:#f2f4f3;border:1px solid #eceef0}
  html[data-assets-theme="light"] #fxmt-update .vbox.new{background:#eef3ff;border:1px solid #c9d8ff}
  html[data-assets-theme="light"] #fxmt-update .vbox small{color:#777}
  html[data-assets-theme="light"] #fxmt-update .vbox.new small{color:#0147ff}
  html[data-assets-theme="light"] #fxmt-update .vbox b{color:#444}
  html[data-assets-theme="light"] #fxmt-update .vbox.new b{color:#0147ff}
  html[data-assets-theme="light"] #fxmt-update .varrow{background:#0147ff}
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
  // Update/download/ready cards render directly in the chosen language
  // (same fxmtLang mechanism as the notification center). Rendering Arabic
  // and letting text-node translators race the platform dictionary mangled
  // these cards («جارٍ تنزيل الUpdate», «Cancel التنزيل»).
  function fxmtLang(){
    try {
      var v = String(localStorage.getItem('fxmt-lang-choice') ||
        localStorage.getItem('fxmt-wallet-language') ||
        document.documentElement.lang || 'ar').toLowerCase().split(/[-_]/)[0];
      return ['ar','en','fr','es','de','tr','pt','ru','zh','ja','hi'].indexOf(v) > -1 ? v : 'ar';
    } catch (e) { return 'ar'; }
  }
  var UPD_I18N = {"badge":{"ar":"تحديث جديد متاح","en":"New update available","fr":"Nouvelle mise à jour disponible","es":"Nueva actualización disponible","de":"Neues Update verfügbar","tr":"Yeni güncelleme mevcut","pt":"Nova atualização disponível","ru":"Доступно новое обновление","zh":"有新更新可用","ja":"新しいアップデートがあります","hi":"नया अपडेट उपलब्ध है"},"title":{"ar":"يوجد إصدار جديد","en":"A new version is available","fr":"Une nouvelle version est disponible","es":"Hay una nueva versión","de":"Neue Version verfügbar","tr":"Yeni bir sürüm var","pt":"Há uma nova versão","ru":"Доступна новая версия","zh":"有新版本","ja":"新しいバージョンがあります","hi":"नया संस्करण उपलब्ध है"},"current":{"ar":"الحالي","en":"Current","fr":"Actuelle","es":"Actual","de":"Aktuell","tr":"Mevcut","pt":"Atual","ru":"Текущая","zh":"当前","ja":"現在","hi":"वर्तमान"},"newVer":{"ar":"الجديد","en":"New","fr":"Nouvelle","es":"Nueva","de":"Neu","tr":"Yeni","pt":"Nova","ru":"Новая","zh":"新","ja":"新しい","hi":"नया"},"later":{"ar":"لاحقاً","en":"Later","fr":"Plus tard","es":"Más tarde","de":"Später","tr":"Daha sonra","pt":"Depois","ru":"Позже","zh":"稍后","ja":"後で","hi":"बाद में"},"cancel":{"ar":"إلغاء","en":"Cancel","fr":"Annuler","es":"Cancelar","de":"Abbrechen","tr":"İptal","pt":"Cancelar","ru":"Отмена","zh":"取消","ja":"キャンセル","hi":"रद्द करें"},"background":{"ar":"بالخلفية","en":"Background","fr":"Arrière-plan","es":"Segundo plano","de":"Hintergrund","tr":"Arka planda","pt":"Segundo plano","ru":"В фоне","zh":"后台","ja":"バックグラウンド","hi":"पृष्ठभूमि में"},"updateNow":{"ar":"تحديث الآن","en":"Update now","fr":"Mettre à jour","es":"Actualizar ahora","de":"Jetzt aktualisieren","tr":"Şimdi güncelle","pt":"Atualizar agora","ru":"Обновить сейчас","zh":"立即更新","ja":"今すぐ更新","hi":"अभी अपडेट करें"},"installNow":{"ar":"تثبيت الآن","en":"Install now","fr":"Installer","es":"Instalar ahora","de":"Jetzt installieren","tr":"Şimdi yükle","pt":"Instalar agora","ru":"Установить сейчас","zh":"立即安装","ja":"今すぐインストール","hi":"अभी इंस्टॉल करें"},"sub":{"ar":"نسخة أحدث من تطبيق FXMT Global بانتظارك.","en":"A newer version of FXMT Global is waiting for you.","fr":"Une version plus récente de FXMT Global vous attend.","es":"Una versión más reciente de FXMT Global te espera.","de":"Eine neuere Version von FXMT Global wartet auf Sie.","tr":"FXMT Global uygulamasının daha yeni bir sürümü sizi bekliyor.","pt":"Uma versão mais recente do FXMT Global está esperando por você.","ru":"Вас ждёт более новая версия FXMT Global.","zh":"FXMT Global 的新版本已准备好。","ja":"FXMT Globalの新しいバージョンが用意されています。","hi":"FXMT Global का नया संस्करण आपका इंतज़ार कर रहा है।"},"downloading":{"ar":"جارٍ تنزيل التحديث","en":"Downloading update","fr":"Téléchargement de la mise à jour","es":"Descargando actualización","de":"Update wird heruntergeladen","tr":"Güncelleme indiriliyor","pt":"Baixando a atualização","ru":"Загрузка обновления","zh":"正在下载更新","ja":"アップデートをダウンロード中","hi":"अपडेट डाउनलोड हो रहा है"},"ready":{"ar":"التحديث جاهز للتثبيت","en":"Update ready to install","fr":"La mise à jour est prête à être installée","es":"Actualización lista para instalar","de":"Update bereit zur Installation","tr":"Güncelleme yüklenmeye hazır","pt":"A atualização está pronta para instalar","ru":"Обновление готово к установке","zh":"更新已准备好安装","ja":"アップデートのインストール準備完了","hi":"अपडेट इंस्टॉल के लिए तैयार है"},"readySub":{"ar":"جاهز — ثبّته الآن أو لاحقاً.","en":"Ready — install it now or later.","fr":"est prête — installez-la maintenant ou plus tard.","es":"lista — instálala ahora o más tarde.","de":"bereit — jetzt oder später installieren.","tr":"hazır — şimdi veya daha sonra yükleyin.","pt":"pronto — instale agora ou depois.","ru":"готово — установите сейчас или позже.","zh":"已就绪 — 现在安装或稍后安装。","ja":"準備完了 — 今すぐ、または後でインストールしてください。","hi":"तैयार है — इसे अभी या बाद में इंस्टॉल करें।"},"bgSub":{"ar":"يُنزَّل في الخلفية — جاهز عند عودتك.","en":"Downloading in the background — ready when you return.","fr":"se télécharge en arrière-plan — prête à votre retour.","es":"se descarga en segundo plano — lista cuando vuelvas.","de":"wird im Hintergrund heruntergeladen — bereit bei Ihrer Rückkehr.","tr":"arka planda indiriliyor — döndüğünüzde hazır olacak.","pt":"está sendo baixado em segundo plano — pronto quando você voltar.","ru":"загружается в фоновом режиме — будет готово к вашему возвращению.","zh":"正在后台下载 — 您返回时即可就绪。","ja":"バックグラウンドでダウンロード中 — 戻ったときに準備完了です。","hi":"पृष्ठभूमि में डाउनलोड हो रहा है — आपके लौटने पर तैयार होगा।"},"nowSub":{"ar":"يُنزَّل الآن — أبقِ التطبيق مفتوحاً.","en":"Downloading now — keep the app open.","fr":"se télécharge maintenant — gardez l'application ouverte.","es":"se está descargando ahora — mantén la app abierta.","de":"wird jetzt heruntergeladen — lassen Sie die App geöffnet.","tr":"şimdi indiriliyor — uygulamayı açık tutun.","pt":"está sendo baixado agora — mantenha o aplicativo aberto.","ru":"загружается сейчас — не закрывайте приложение.","zh":"正在下载 — 请保持应用打开。","ja":"ダウンロード中です — アプリを開いたままにしてください。","hi":"अभी डाउनलोड हो रहा है — ऐप खुला रखें।"},"downloaded":{"ar":"تم التنزيل بنجاح","en":"Downloaded successfully","fr":"Téléchargement réussi","es":"Descarga completada","de":"Download erfolgreich","tr":"Başarıyla indirildi","pt":"Baixado com sucesso","ru":"Загрузка завершена успешно","zh":"下载成功","ja":"ダウンロードが完了しました","hi":"डाउनलोड सफल हुआ"},"connecting":{"ar":"جارٍ الاتصال…","en":"Connecting…","fr":"Connexion…","es":"Conectando…","de":"Verbindung wird hergestellt…","tr":"Bağlanıyor…","pt":"Conectando…","ru":"Подключение…","zh":"正在连接…","ja":"接続中…","hi":"कनेक्ट हो रहा है…"},"cancelled":{"ar":"تم إلغاء التنزيل","en":"Download cancelled","fr":"Téléchargement annulé","es":"Descarga cancelada","de":"Download abgebrochen","tr":"İndirme iptal edildi","pt":"Download cancelado","ru":"Загрузка отменена","zh":"下载已取消","ja":"ダウンロードをキャンセルしました","hi":"डाउनलोड रद्द कर दिया गया"},"continues":{"ar":"يستمر التنزيل في الخلفية","en":"Download continues in the background","fr":"Le téléchargement continue en arrière-plan","es":"La descarga continúa en segundo plano","de":"Download läuft im Hintergrund weiter","tr":"İndirme arka planda devam ediyor","pt":"O download continua em segundo plano","ru":"Загрузка продолжается в фоновом режиме","zh":"下载将在后台继续","ja":"ダウンロードはバックグラウンドで続行します","hi":"डाउनलोड पृष्ठभूमि में जारी है"},"paused":{"ar":"متوقف مؤقتاً بانتظار الاتصال… سيستأنف تلقائياً","en":"Paused waiting for connection… will resume automatically","fr":"En pause en attendant la connexion… il reprendra automatiquement","es":"En pausa esperando conexión… se reanudará automáticamente","de":"Pausiert, wartet auf Verbindung… wird automatisch fortgesetzt","tr":"Bağlantı beklenerek duraklatıldı… otomatik olarak devam edecek","pt":"Pausado aguardando conexão… será retomado automaticamente","ru":"Приостановлено в ожидании подключения… возобновится автоматически","zh":"已暂停，等待连接…将自动恢复","ja":"接続待ちで一時停止中… 自動で再開します","hi":"कनेक्शन की प्रतीक्षा में रुका है… अपने आप फिर शुरू होगा"},"dlError":{"ar":"تعذر تنزيل التحديث","en":"Could not download the update","fr":"Impossible de télécharger la mise à jour","es":"No se pudo descargar la actualización","de":"Update konnte nicht heruntergeladen werden","tr":"Güncelleme indirilemedi","pt":"Não foi possível baixar a atualização","ru":"Не удалось загрузить обновление","zh":"无法下载更新","ja":"アップデートをダウンロードできませんでした","hi":"अपडेट डाउनलोड नहीं हो सका"},"bgErrorSub":{"ar":"تعذّر إكمال التنزيل في الخلفية. تحقق من اتصالك بالإنترنت وحاول مجدداً.","en":"Could not finish downloading in the background. Check your internet connection and try again.","fr":"Impossible de terminer le téléchargement en arrière-plan. Vérifiez votre connexion Internet et réessayez.","es":"No se pudo completar la descarga en segundo plano. Comprueba tu conexión a internet e inténtalo de nuevo.","de":"Der Download im Hintergrund konnte nicht abgeschlossen werden. Prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.","tr":"Arka planda indirme tamamlanamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.","pt":"Não foi possível concluir o download em segundo plano. Verifique sua conexão com a internet e tente novamente.","ru":"Не удалось завершить загрузку в фоновом режиме. Проверьте подключение к интернету и попробуйте ещё раз.","zh":"无法在后台完成下载。请检查网络连接后重试。","ja":"バックグラウンドでのダウンロードを完了できませんでした。インターネット接続を確認して、もう一度お試しください。","hi":"पृष्ठभूमि डाउनलोड पूरा नहीं हो सका। अपना इंटरनेट कनेक्शन जाँचकर फिर कोशिश करें।"},"done":{"ar":"اكتمل التنزيل","en":"Download complete","fr":"Téléchargement terminé","es":"Descarga completada","de":"Download abgeschlossen","tr":"İndirme tamamlandı","pt":"Download concluído","ru":"Загрузка завершена","zh":"下载完成","ja":"ダウンロード完了","hi":"डाउनलोड पूरा हुआ"},"doneSub":{"ar":"اضغط «تثبيت الآن» لإكمال تحديث التطبيق.<br>إذا طلب الهاتف إذن تثبيت التطبيقات، اسمح لـ FXMT Global ثم ارجع واضغط تثبيت.","en":"Tap “Install now” to finish updating the app.<br>If your phone asks for permission to install apps, allow FXMT Global, then come back and tap Install.","fr":"Appuyez sur « Installer maintenant » pour terminer la mise à jour de l'application.<br>Si le téléphone demande l'autorisation d'installer des applications, autorisez FXMT Global, puis revenez et appuyez sur Installer.","es":"Toca «Instalar ahora» para completar la actualización de la app.<br>Si el teléfono pide permiso para instalar apps, permítelo para FXMT Global, vuelve y toca Instalar.","de":"Tippen Sie auf „Jetzt installieren“, um das App-Update abzuschließen.<br>Wenn das Telefon nach der Erlaubnis zur App-Installation fragt, erlauben Sie sie FXMT Global, kehren Sie zurück und tippen Sie auf Installieren.","tr":"Uygulama güncellemesini tamamlamak için «Şimdi yükle»ye dokunun.<br>Telefon uygulama yükleme izni isterse FXMT Global'e izin verin, ardından geri dönüp yükleye dokunun.","pt":"Toque em “Instalar agora” para concluir a atualização do aplicativo.<br>Se o telefone pedir permissão para instalar aplicativos, permita para o FXMT Global, volte e toque em instalar.","ru":"Нажмите «Установить сейчас», чтобы завершить обновление приложения.<br>Если телефон запросит разрешение на установку приложений, разрешите его для FXMT Global, затем вернитесь и нажмите «Установить».","zh":"点按“立即安装”以完成应用更新。<br>如果手机要求授予安装应用的权限，请允许 FXMT Global，然后返回并点按安装。","ja":"「今すぐインストール」をタップしてアプリのアップデートを完了してください。<br>スマートフォンでアプリのインストール許可を求められたら、FXMT Globalに許可してから戻り、インストールをタップしてください。","hi":"ऐप अपडेट पूरा करने के लिए «अभी इंस्टॉल करें» दबाएँ।<br>यदि फ़ोन ऐप इंस्टॉल करने की अनुमति माँगे, तो FXMT Global को अनुमति दें, फिर वापस आकर इंस्टॉल दबाएँ।"},"errorSub":{"ar":"حدث خطأ أثناء التنزيل، تحقق من اتصال الإنترنت وحاول مرة أخرى.","en":"An error occurred during download. Check your internet connection and try again.","fr":"Une erreur s'est produite pendant le téléchargement ; vérifiez votre connexion Internet et réessayez.","es":"Ocurrió un error durante la descarga. Comprueba tu conexión a internet e inténtalo de nuevo.","de":"Beim Download ist ein Fehler aufgetreten. Prüfen Sie die Internetverbindung und versuchen Sie es erneut.","tr":"İndirme sırasında bir hata oluştu, internet bağlantınızı kontrol edip tekrar deneyin.","pt":"Ocorreu um erro durante o download. Verifique a conexão com a internet e tente novamente.","ru":"Во время загрузки произошла ошибка. Проверьте подключение к интернету и попробуйте ещё раз.","zh":"下载时出错，请检查网络连接后重试。","ja":"ダウンロード中にエラーが発生しました。インターネット接続を確認して、もう一度お試しください。","hi":"डाउनलोड के दौरान त्रुटि हुई, इंटरनेट कनेक्शन जाँचकर फिर कोशिश करें।"},"browserDl":{"ar":"تنزيل عبر المتصفح","en":"Download via browser","fr":"Télécharger via le navigateur","es":"Descargar desde el navegador","de":"Über Browser herunterladen","tr":"Tarayıcı üzerinden indir","pt":"Baixar pelo navegador","ru":"Загрузить через браузер","zh":"通过浏览器下载","ja":"ブラウザからダウンロード","hi":"ब्राउज़र से डाउनलोड करें"},"timeout":{"ar":"انتهت مهلة الاتصال","en":"Connection timed out","fr":"Délai de connexion dépassé","es":"Se agotó el tiempo de conexión","de":"Verbindung abgelaufen","tr":"Bağlantı zaman aşımına uğradı","pt":"O tempo de conexão esgotou","ru":"Время ожидания подключения истекло","zh":"连接已超时","ja":"接続がタイムアウトしました","hi":"कनेक्शन का समय समाप्त हो गया"},"retry":{"ar":"إعادة المحاولة","en":"Retry","fr":"Réessayer","es":"Reintentar","de":"Erneut versuchen","tr":"Tekrar dene","pt":"Tentar novamente","ru":"Повторить","zh":"重试","ja":"再試行","hi":"फिर कोशिश करें"},"close":{"ar":"إغلاق","en":"Close","fr":"Fermer","es":"Cerrar","de":"Schließen","tr":"Kapat","pt":"Fechar","ru":"Закрыть","zh":"关闭","ja":"閉じる","hi":"बंद करें"},"installerErr":{"ar":"تعذر فتح مثبّت الحزم، اسمح بتثبيت التطبيقات لـ FXMT Global ثم حاول مجدداً","en":"Could not open the package installer. Allow app installs for FXMT Global, then try again","fr":"Impossible d'ouvrir l'installateur de paquets ; autorisez l'installation d'applications pour FXMT Global, puis réessayez","es":"No se pudo abrir el instalador de paquetes. Permite instalar apps para FXMT Global e inténtalo de nuevo","de":"Paket-Installer konnte nicht geöffnet werden. Erlauben Sie FXMT Global die Installation von Apps und versuchen Sie es erneut","tr":"Paket yükleyici açılamadı, FXMT Global için uygulama yüklemeye izin verin ve tekrar deneyin","pt":"Não foi possível abrir o instalador de pacotes. Permita a instalação de aplicativos para o FXMT Global e tente novamente","ru":"Не удалось открыть установщик пакетов. Разрешите установку приложений для FXMT Global и попробуйте ещё раз","zh":"无法打开软件包安装程序，请允许 FXMT Global 安装应用，然后重试","ja":"パッケージインストーラーを開けませんでした。FXMT Globalにアプリのインストールを許可してから、もう一度お試しください","hi":"पैकेज इंस्टॉलर नहीं खुल सका, FXMT Global को ऐप इंस्टॉल करने की अनुमति दें, फिर कोशिश करें"},"installerErr2":{"ar":"تعذر فتح مثبّت الحزم، جرّب التنزيل عبر المتصفح","en":"Could not open the package installer. Try downloading via the browser","fr":"Impossible d'ouvrir l'installateur de paquets ; essayez de télécharger via le navigateur","es":"No se pudo abrir el instalador de paquetes; prueba a descargar desde el navegador","de":"Paket-Installer konnte nicht geöffnet werden. Versuchen Sie den Download über den Browser","tr":"Paket yükleyici açılamadı, tarayıcı üzerinden indirmeyi deneyin","pt":"Não foi possível abrir o instalador de pacotes. Tente baixar pelo navegador","ru":"Не удалось открыть установщик пакетов, попробуйте загрузить через браузер","zh":"无法打开软件包安装程序，请尝试通过浏览器下载","ja":"パッケージインストーラーを開けませんでした。ブラウザからダウンロードをお試しください","hi":"पैकेज इंस्टॉलर नहीं खुल सका, ब्राउज़र से डाउनलोड करने की कोशिश करें"},"latest":{"ar":"أحدث إصدار مثبت (","en":"Latest version installed (","fr":"Dernière version installée (","es":"Versión más reciente instalada (","de":"Neueste Version installiert (","tr":"En son sürüm yüklü (","pt":"Versão mais recente instalada (","ru":"Установлена последняя версия (","zh":"已安装最新版本 (","ja":"最新バージョンをインストール済み (","hi":"नवीनतम संस्करण इंस्टॉल है ("},"checkErr":{"ar":"تعذر التحقق من التحديثات، تحقق من الاتصال","en":"Could not check for updates. Check your connection","fr":"Impossible de vérifier les mises à jour ; vérifiez la connexion","es":"No se pudieron comprobar las actualizaciones; comprueba la conexión","de":"Updates konnten nicht geprüft werden. Prüfen Sie die Verbindung","tr":"Güncellemeler kontrol edilemedi, bağlantıyı kontrol edin","pt":"Não foi possível verificar atualizações. Verifique a conexão","ru":"Не удалось проверить обновления, проверьте подключение","zh":"无法检查更新，请检查连接","ja":"アップデートを確認できませんでした。接続を確認してください","hi":"अपडेट की जाँच नहीं हो सकी, कनेक्शन जाँचें"}};
  function updT(key){ var m = UPD_I18N[key] || {}; return m[fxmtLang()] || m.en || key; }
  function updDir(el){ var l = fxmtLang(); el.dir = l === 'ar' ? 'rtl' : 'ltr'; el.lang = l; return el; }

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
  // Channel-aware download URLs, constructed from the validated
  // version only (JSON URLs are never trusted). Legacy installs
  // (< 2.5.0) use the frozen legacy channel; final installs
  // (>= 2.5.0) use downloads-final / android-final. app-debug.apk is
  // never used: it stays frozen at the last pre-transition build.
  var APK = 'https://compsaan.github.io/FXMTGlobal/download.html';
  function apkFileName(version){ return 'FXMT-Global-' + version + '.apk'; }
  function isFinalVersion(v){
    var p = String(v || '').split('.').map(function(n){ return parseInt(n, 10) || 0; });
    return p[0] > 2 || (p[0] === 2 && p[1] >= 5);
  }
  function apkUrls(version, info){
    if (!/^\\d+\\.\\d+\\.\\d+$/.test(String(version || ''))) return [APK];
    if (isFinalVersion(version)) {
      return [
        'https://cdn.jsdelivr.net/gh/compsaan/FXMTGlobal@downloads-final/' + apkFileName(version),
        'https://github.com/compsaan/FXMTGlobal/releases/download/android-final/' + apkFileName(version)
      ];
    }
    return [
      'https://cdn.jsdelivr.net/gh/compsaan/FXMTGlobal@downloads/' + apkFileName(version),
      'https://github.com/compsaan/FXMTGlobal/releases/download/android-latest/' + apkFileName(version)
    ];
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
    if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-dl');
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
    if (upd) { if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-update'); upd.remove(); }
    var d = updDir(document.createElement('div')); d.id = 'fxmt-dl';
    d.innerHTML = '<div class="card">' +
      '<div class="head"><div class="iconwrap"><img src="fxmt-512.png" alt="FXMT Global"></div>' +
      '<div class="headtx"><h2 class="t"></h2><p class="sub"></p></div></div>' +
      '<div class="bar indet"><div class="fill"></div></div>' +
      '<div class="stats"><span class="pct">…</span><span class="mb">' + updT('connecting') + '</span></div>' +
      '<div class="row"></div></div>';
    d.querySelector('.t').textContent = titleText;
    d.querySelector('.sub').innerHTML = subHtml;
    document.body.appendChild(d);
    if(window.__fxmtBackStack)window.__fxmtBackStack.push('fxmt-dl',function(){var b=d.querySelector('.hide')||d.querySelector('.later')||d.querySelector('.close')||d.querySelector('.cancel');if(b)b.click();else closeDl();},function(){return d.isConnected;});
    return d;
  }
  function showReadyCard(version, path){
    if (window.__fxmtReadyShown === version) return;
    window.__fxmtReadyShown = version;
    closeDl();
    var d = dlCard(updT('ready'),
      '<span dir="ltr">v' + version + '</span> ' + updT('readySub'));
    d.querySelector('.bar').classList.remove('indet');
    d.querySelector('.fill').style.width = '100%';
    d.querySelector('.pct').textContent = '100%';
    d.querySelector('.mb').textContent = updT('downloaded');
    var row = d.querySelector('.row');
    row.innerHTML = '<button class="ghost later"></button><button class="main install"></button>';
    row.querySelector('.later').textContent = updT('later');
    row.querySelector('.install').textContent = updT('installNow');
    row.querySelector('.later').onclick = closeDl;
    row.querySelector('.install').onclick = function(){
      installApk(path).catch(function(){ toast(updT('installerErr')); });
    };
  }
  function watchBgDownload(remote, info, urls, urlIndex){
    var UP = updatePlugin();
    var d = dlCard(updT('downloading'),
      '<span dir="ltr">v' + (remote || '') + '</span> ' + updT('bgSub'));
    var bar = d.querySelector('.bar'), fill = d.querySelector('.fill'),
        pct = d.querySelector('.pct'), mb = d.querySelector('.mb'),
        title = d.querySelector('.t'), sub = d.querySelector('.sub'),
        row = d.querySelector('.row');
    row.innerHTML = '<button class="ghost cancel"></button><button class="main hide"></button>';
    row.querySelector('.cancel').textContent = updT('cancel');
    row.querySelector('.hide').textContent = updT('background');
    var timer = null, stopped = false, statusFailures = 0;
    function stop(){ stopped = true; if (timer) clearInterval(timer); }
    row.querySelector('.hide').onclick = function(){ stop(); closeDl(); toast(updT('continues')); startReadyWatcher(); };
    row.querySelector('.cancel').onclick = function(){
      stop(); clearDlState();
      UP.cancel().catch(function(){});
      closeDl(); toast(updT('cancelled'));
    };
    function statusFailed(){
      // v2.5.7: a failing status check used to be swallowed silently,
      // leaving the card stuck on «connecting» forever. After a few
      // consecutive failures, fall through to the next URL or show the
      // clear download-error card (11 languages) with retry.
      if (stopped) return;
      statusFailures++;
      if (statusFailures < 5) return;
      stop();
      if (urls && urlIndex + 1 < urls.length) {
        startBgDownload(remote, info, urls, urlIndex + 1);
      } else showBgError(remote, info);
    }
    function poll(){
      UP.status().then(function(st){
        if (stopped) return;
        if (!st) { statusFailed(); return; }
        statusFailures = 0;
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
        if (st.state === 'paused') mb.textContent = updT('paused');
      }).catch(function(){ statusFailed(); });
    }
    poll();
    timer = setInterval(poll, 900);
  }
  function showBgError(remote, info){
    var d = dlCard(updT('dlError'), updT('bgErrorSub'));
    d.querySelector('.bar').classList.remove('indet');
    d.querySelector('.pct').textContent = '';
    d.querySelector('.mb').textContent = '';
    var row = d.querySelector('.row');
    row.innerHTML = '<button class="ghost close"></button><button class="main retry"></button>';
    row.querySelector('.close').textContent = updT('close');
    row.querySelector('.retry').textContent = updT('retry');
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
        } else if (st.state === 'failed') {
          clearInterval(readyWatcher); readyWatcher = null;
          clearDlState();
          if (st.version && newer(st.version, CURRENT)) showBgError(st.version, latestInfo);
        }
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
      else if (st.state === 'failed') { clearDlState(); showBgError(st.version, latestInfo); }
    }).catch(function(){});
  }
  function startDownload(remote, info){
    var FS = Cap.Plugins && Cap.Plugins.Filesystem;
    var FO = Cap.Plugins && Cap.Plugins.FileOpener;
    info = info || latestInfo;
    var versionedUrl = apkUrls(remote, info)[0];
    if (!FS || !FS.downloadFile || !FO || !FO.open) { browserDownload(versionedUrl); return; }
    var saveName = remote ? apkFileName(remote) : 'fxmt-update.apk';
    if (updatePlugin()) { startBgDownload(remote, info, apkUrls(remote, info), 0); return; }
    var upd = document.getElementById('fxmt-update');
    if (upd) { if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-update'); upd.remove(); }
    closeDl();
    var state = dlState = { cancelled: false, path: null, listener: null };
    var d = updDir(document.createElement('div')); d.id = 'fxmt-dl';
    d.innerHTML = '<div class="card">' +
      '<div class="head"><div class="iconwrap"><img src="fxmt-512.png" alt="FXMT Global"></div>' +
      '<div class="headtx"><h2 class="t"></h2>' +
      '<p class="sub"><span dir="ltr">v' + (remote || '') + '</span> ' + updT('nowSub') + '</p></div></div>' +
      '<div class="bar indet"><div class="fill"></div></div>' +
      '<div class="stats"><span class="pct">…</span><span class="mb">' + updT('connecting') + '</span></div>' +
      '<div class="row"><button class="ghost cancel"></button></div>' +
      '</div>';
    d.querySelector('.t').textContent = updT('downloading');
    d.querySelector('.cancel').textContent = updT('cancel');
    document.body.appendChild(d);
    if(window.__fxmtBackStack)window.__fxmtBackStack.push('fxmt-dl',function(){var b=d.querySelector('.hide')||d.querySelector('.later')||d.querySelector('.close')||d.querySelector('.cancel');if(b)b.click();else closeDl();},function(){return d.isConnected;});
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
      toast(updT('cancelled'));
    };
    function showDone(){
      title.textContent = updT('done');
      sub.innerHTML = updT('doneSub');
      bar.classList.remove('indet'); fill.style.width = '100%'; pct.textContent = '100%';
      row.innerHTML = '<button class="ghost close"></button><button class="main install"></button>';
      row.querySelector('.close').textContent = updT('close');
      row.querySelector('.install').textContent = updT('installNow');
      row.querySelector('.close').onclick = closeDl;
      row.querySelector('.install').onclick = function(){
        installApk(state.path).catch(function(){ toast(updT('installerErr2')); });
      };
      // Open the system installer straight away; this screen stays
      // behind it so «تثبيت الآن» remains available if it is dismissed.
      installApk(state.path).catch(function(){});
    }
    function showError(detail){
      bar.classList.remove('indet');
      title.textContent = updT('dlError');
      sub.textContent = updT('errorSub') + (detail ? ' (' + detail + ')' : '');
      row.innerHTML = '<button class="ghost close"></button><button class="main retry"></button>';
      row.querySelector('.close').textContent = updT('close');
      row.querySelector('.retry').textContent = updT('retry');
      var alt = document.createElement('button');
      alt.className = 'alt'; alt.textContent = updT('browserDl');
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
      fill.style.width = '0%'; pct.textContent = '…'; mb.textContent = updT('connecting');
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
        else { cleanupListener(); showError(updT('timeout')); }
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
    var forced = isFinalVersion(CURRENT);
    if (document.getElementById('fxmt-update') || document.getElementById('fxmt-dl')) return;
    var d = updDir(document.createElement('div')); d.id='fxmt-update';
    d.innerHTML = '<div class="card">' +
      '<div class="head"><div class="iconwrap"><img src="fxmt-512.png" alt="FXMT Global"></div>' +
      '<div class="headtx"><span class="badge"></span><h2></h2></div></div>' +
      '<p class="sub"></p>' +
      '<div class="vers">' +
        '<div class="vbox"><small class="cur"></small><b>v' + CURRENT + '</b></div>' +
        '<div class="varrow"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></div>' +
        '<div class="vbox new"><small class="newl"></small><b>v' + remote + '</b></div>' +
      '</div>' +
      '<div class="row">' +
        (forced ? '' : '<button class="later"></button>') +
        '<button class="dl"></button>' +
      '</div></div>';
    d.querySelector('.badge').textContent = updT('badge');
    d.querySelector('h2').textContent = updT('title');
    d.querySelector('.sub').textContent = updT('sub');
    d.querySelector('.cur').textContent = updT('current');
    d.querySelector('.newl').textContent = updT('newVer');
    if (!forced) d.querySelector('.later').textContent = updT('later');
    d.querySelector('.dl').textContent = updT('updateNow');
    document.body.appendChild(d);
    if(window.__fxmtBackStack)window.__fxmtBackStack.push('fxmt-update',function(){if(forced)return;var b=d.querySelector('.later');if(b)b.click();},function(){return d.isConnected;});
    if (!forced) d.querySelector('.later').onclick = function(){
      if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-update');
      d.classList.add('closing');
      setTimeout(function(){ d.remove(); }, 230);
    };
    d.querySelector('.dl').onclick = function(){ startDownload(remote, info); };
  }
  function toast(msg){
    var t = document.getElementById('fxmt-exit-toast');
    if (!t){ t = document.createElement('div'); t.id='fxmt-exit-toast'; document.body.appendChild(t); }
    updDir(t);
    t.innerHTML = '<span class="tic">' + CHECK + '</span><span>' + msg + '</span>';
    t.classList.add('show');
    setTimeout(function(){ t.classList.remove('show'); }, 2600);
  }
  function checkUpdate(manual){
    var finalApp = isFinalVersion(CURRENT);
    var sources = finalApp ? [
      'https://cdn.jsdelivr.net/gh/compsaan/FXMTGlobal@main/app-download.json',
      'https://compsaan.github.io/FXMTGlobal/app-download.json',
      'https://raw.githubusercontent.com/compsaan/FXMTGlobal/main/app-download.json'
    ] : [
      'https://raw.githubusercontent.com/compsaan/FXMTGlobal/android-app/app-version.json'
    ];
    function validInfo(j){
      if (!j || !/^\\d+\\.\\d+\\.\\d+$/.test(String(j.version || ''))) return false;
      if (finalApp) return j.state === 'ready' && isFinalVersion(j.version);
      return !isFinalVersion(j.version);
    }
    return new Promise(function(resolve){
      var infos = [], pending = sources.length, settled = false;
      var graceTimer = null;
      var capTimer = setTimeout(finish, 7000);
      function finish(){
        if (settled) return;
        settled = true;
        clearTimeout(capTimer);
        if (graceTimer) clearTimeout(graceTimer);
        var valid = infos.filter(validInfo)
          .sort(function(a, b){ return newer(a.version, b.version) ? 1 : -1; });
        var j = valid[valid.length - 1] || null;
        if (j) { latestInfo = j; }
        if (j && newer(j.version, CURRENT)) show(j.version, j);
        else if (manual) toast(j ? updT('latest') + CURRENT + ')' : updT('checkErr'));
        resolve(j);
      }
      sources.forEach(function(u){
        var ctrl = ('AbortController' in window) ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, 7000) : null;
        var opts = { cache: 'no-store' };
        if (ctrl) opts.signal = ctrl.signal;
        fetch(u + '?t=' + Date.now(), opts)
          .then(function(r){ return r.ok ? r.json() : null; })
          .catch(function(){ return null; })
          .then(function(j){
            if (timer) clearTimeout(timer);
            if (settled) return;
            infos.push(j);
            pending--;
            if (validInfo(j) && newer(j.version, CURRENT) && !graceTimer) {
              graceTimer = setTimeout(finish, 2500);
            }
            if (pending === 0) finish();
          });
      });
    });
  }
  setTimeout(checkPendingDownload, 900);
  var fgUpdateCheckBusy = false;
  document.addEventListener('visibilitychange', function(){
    if (document.hidden) return;
    checkPendingDownload();
    if (fgUpdateCheckBusy) return;
    fgUpdateCheckBusy = true;
    checkUpdate(false).then(
      function(){ fgUpdateCheckBusy = false; },
      function(){ fgUpdateCheckBusy = false; }
    );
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
<!--
  FXMT transition announcement - prepare-web injection snippet (DRAFT).
  Insert INSIDE the inject template literal in scripts/prepare-web.mjs,
  immediately after the fxmt-android-update script closes
  (line ~797 in the v2.4.85 file) and before fxmt-android-back.
  Because it lives inside that template literal, this snippet must contain
  NO backtick characters and exactly ONE dollar-brace interpolation: the
  appVersion one in the CURRENT line below (same pattern as line ~339).
  The build-time syntax gate (startup + inject) covers this script.
  It renders directly in the chosen language (UPD_I18N pattern); do NOT add
  these strings to fxmtAppStrings.
  Shows ONLY when ALL are true:
    - native Capacitor platform (never on the platform link / browser),
    - installed version is exactly 2.4.86 (never the final 2.5.0+ build,
      never older builds),
    - app-download.json on main reports state ready with version 2.5.0+
      (fail-closed: offline / staged / invalid means no announcement).
-->
<style id="fxmt-transition-style">
  #fxmt-transition{position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,2,12,.68);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:fxmt-fade .25s ease both;transition:opacity .2s}
  #fxmt-transition.closing{opacity:0}
  #fxmt-transition .card{position:relative;width:100%;max-width:360px;max-height:calc(100dvh - 40px);overflow:auto;box-sizing:border-box;color:#fff7ff;padding:26px 22px 20px;border-radius:26px;background:linear-gradient(165deg,#2a1450,#1d102f 55%,#170b28);border:1px solid rgba(183,92,255,.45);box-shadow:0 24px 56px rgba(0,0,0,.55);animation:fxmt-pop .35s cubic-bezier(.2,.9,.3,1.1) both;text-align:center}
  #fxmt-transition .card::before{content:"";position:absolute;top:14px;left:26px;right:26px;height:5px;border-radius:999px;background:linear-gradient(90deg,#9355e8,#b75cff)}
  #fxmt-transition .shield{width:64px;height:64px;margin:12px auto 14px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#c084fc,#9355e8 70%);box-shadow:0 10px 26px rgba(147,85,232,.45)}
  #fxmt-transition .shield svg{width:32px;height:32px}
  #fxmt-transition h2{margin:0 0 8px;font-size:23px;font-weight:900;line-height:1.35;color:#fff}
  #fxmt-transition .body{margin:0 0 16px;font-size:14px;line-height:1.75;color:#e3d0f7}
  #fxmt-transition .steps{margin:0 0 14px;padding:0;list-style:none;text-align:start}
  #fxmt-transition .steps li{display:flex;align-items:center;gap:12px;padding:12px 2px;font-size:14.5px;font-weight:700;line-height:1.6}
  #fxmt-transition .steps li + li{border-top:1px solid rgba(255,255,255,.1)}
  #fxmt-transition .steps .n{flex:none;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid #b75cff;color:#e4baff;font-size:13px;font-weight:900;direction:ltr}
  #fxmt-transition .safe{margin:0 0 16px;padding:12px 14px;border-radius:14px;background:rgba(183,92,255,.16);font-size:13.5px;font-weight:800;line-height:1.6;color:#f0e2ff}
  #fxmt-transition button{border:0;cursor:pointer;font-family:inherit;text-align:center;transition:transform .15s}
  #fxmt-transition button:active{transform:scale(.97)}
  #fxmt-transition .go{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:54px;padding:12px 16px;border-radius:16px;font-size:16.5px;font-weight:900;color:#fff;background:linear-gradient(125deg,#b75cff,#9355e8);box-shadow:0 12px 28px rgba(147,85,232,.42)}
  #fxmt-transition .go svg{width:19px;height:19px;flex:none}
  #fxmt-transition .opens{margin:11px 0 2px;font-size:12.5px;color:#c6aed8;line-height:1.6}
  #fxmt-transition .later{display:block;margin:6px auto 0;padding:9px 18px;background:none;font-size:13.5px;font-weight:700;color:#c6aed8;text-decoration:underline}
  html[data-assets-theme="light"] #fxmt-transition{background:rgba(15,23,42,.45)}
  html[data-assets-theme="light"] #fxmt-transition .card{color:#111;background:#fff;border:1px solid #eceef0;box-shadow:0 24px 56px rgba(15,23,42,.22)}
  html[data-assets-theme="light"] #fxmt-transition .card::before{background:#0147ff}
  html[data-assets-theme="light"] #fxmt-transition .shield{background:#0147ff;box-shadow:0 10px 26px rgba(1,71,255,.3)}
  html[data-assets-theme="light"] #fxmt-transition h2{color:#111}
  html[data-assets-theme="light"] #fxmt-transition .body{color:#5b6472}
  html[data-assets-theme="light"] #fxmt-transition .steps li + li{border-top-color:#eceef3}
  html[data-assets-theme="light"] #fxmt-transition .steps .n{border-color:#0147ff;color:#0147ff}
  html[data-assets-theme="light"] #fxmt-transition .safe{background:#eef3ff;color:#0147ff}
  html[data-assets-theme="light"] #fxmt-transition .go{background:#0147ff;box-shadow:0 12px 28px rgba(1,71,255,.28)}
  html[data-assets-theme="light"] #fxmt-transition .opens{color:#777}
  html[data-assets-theme="light"] #fxmt-transition .later{color:#5b6472}
</style>
<script id="fxmt-transition-announcement">
(function () {
  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;
  var CURRENT = ${JSON.stringify(appVersion)};
  /*PURE-START*/
  var FXMT_TRANSITION_VERSION = "2.4.86";
  var FXMT_FINAL_MIN = "2.5.0";
  var FXMT_DOWNLOAD_PAGE = "https://compsaan.github.io/FXMTGlobal/download.html";
  var FXMT_LANGS = ["ar","en","fr","es","de","tr","pt","ru","zh","ja","hi"];
  function fxmtCmpVer(a, b) {
    var pa = String(a).split(".").map(Number), pb = String(b).split(".").map(Number);
    for (var i = 0; i < 3; i++) {
      if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
    }
    return 0;
  }
  /* Announcement may show only for the exact transition build, and only
     when the main channel reports the final build ready. Anything else
     (older app, final app, staged, invalid payload) is a hard no. */
  function fxmtTransitionReady(current, info) {
    if (current !== FXMT_TRANSITION_VERSION) return false;
    if (!info || typeof info !== "object") return false;
    if (String(info.state || "") !== "ready") return false;
    var v = String(info.version || "");
    if (!/^\\d+\\.\\d+\\.\\d+$/.test(v)) return false;
    return fxmtCmpVer(v, FXMT_FINAL_MIN) >= 0;
  }
  function fxmtSnoozed(now, until) { return typeof until === "number" && now < until; }
  function fxmtDownloadPageUrl(lang, theme) {
    var l = FXMT_LANGS.indexOf(lang) > -1 ? lang : "ar";
    var th = theme === "light" ? "light" : "dark";
    return FXMT_DOWNLOAD_PAGE + "?lang=" + l + "&theme=" + th;
  }
  /*PURE-END*/

  if (CURRENT !== FXMT_TRANSITION_VERSION) return;

  var I18N = {
    title:  {ar:"تحديث أمني مهم",en:"Important security update",fr:"Mise à jour de sécurité importante",es:"Actualización de seguridad importante",de:"Wichtiges Sicherheitsupdate",tr:"Önemli güvenlik güncellemesi",pt:"Atualização de segurança importante",ru:"Важное обновление безопасности",zh:"重要安全更新",ja:"重要なセキュリティアップデート",hi:"महत्वपूर्ण सुरक्षा अपडेट"},
    body:   {ar:"أصبحت نسخة جديدة من التطبيق جاهزة. اضغط الزر وسيفتح المتصفح فوراً لتنزيلها.",en:"A new version of the app is ready. Tap the button and the browser will open right away to download it.",fr:"Une nouvelle version de l'application est prête. Touchez le bouton et le navigateur s'ouvrira immédiatement pour la télécharger.",es:"Una nueva versión de la aplicación está lista. Pulsa el botón y el navegador se abrirá enseguida para descargarla.",de:"Eine neue App-Version ist bereit. Auf den Button tippen, dann öffnet sich sofort der Browser zum Herunterladen.",tr:"Uygulamanın yeni sürümü hazır. Düğmeye dokunun, indirmek için tarayıcı hemen açılacaktır.",pt:"Uma nova versão da aplicação está pronta. Toque no botão e o navegador abrirá de imediato para a descarregar.",ru:"Новая версия приложения готова. Нажмите кнопку — браузер сразу откроется для загрузки.",zh:"应用的新版本已准备好。点按按钮，浏览器将立即打开以供下载。",ja:"アプリの新しいバージョンが用意できました。ボタンをタップすると、ダウンロードのためにブラウザーがすぐに開きます。",hi:"ऐप का नया संस्करण तैयार है। बटन दबाएँ, डाउनलोड के लिए ब्राउज़र तुरंत खुलेगा।"},
    step1:  {ar:"افتح المتصفح من الزر أسفل الإعلان",en:"Open the browser from the button below",fr:"Ouvrez le navigateur depuis le bouton ci-dessous",es:"Abre el navegador desde el botón de abajo",de:"Den Browser über den Button unten öffnen",tr:"Aşağıdaki düğmeden tarayıcıyı açın",pt:"Abra o navegador a partir do botão abaixo",ru:"Откройте браузер кнопкой ниже",zh:"通过下方按钮打开浏览器",ja:"下のボタンからブラウザーを開いてください",hi:"नीचे के बटन से ब्राउज़र खोलें"},
    step2:  {ar:"اقرأ التعليمات ونزّل النسخة الجديدة",en:"Read the instructions and download the new version",fr:"Lisez les instructions et téléchargez la nouvelle version",es:"Lee las instrucciones y descarga la nueva versión",de:"Anleitung lesen und die neue Version herunterladen",tr:"Talimatları okuyun ve yeni sürümü indirin",pt:"Leia as instruções e descarregue a nova versão",ru:"Прочитайте инструкцию и скачайте новую версию",zh:"阅读说明并下载新版本",ja:"手順を読んで新しいバージョンをダウンロードしてください",hi:"निर्देश पढ़ें और नया संस्करण डाउनलोड करें"},
    step3:  {ar:"بعد اكتمال التنزيل احذف القديم وثبّت الجديد",en:"After the download completes, delete the old app and install the new one",fr:"Une fois le téléchargement terminé, supprimez l'ancienne application et installez la nouvelle",es:"Cuando termine la descarga, elimina la aplicación antigua e instala la nueva",de:"Nach Abschluss des Downloads die alte App löschen und die neue installieren",tr:"İndirme tamamlandıktan sonra eski uygulamayı silip yenisini yükleyin",pt:"Depois de a descarga concluir, elimine a aplicação antiga e instale a nova",ru:"После завершения загрузки удалите старое приложение и установите новое",zh:"下载完成后，删除旧应用并安装新应用",ja:"ダウンロード完了後、古いアプリを削除して新しいアプリをインストールしてください",hi:"डाउनलोड पूरा होने के बाद पुराना ऐप हटाएँ और नया इंस्टॉल करें"},
    safe:   {ar:"حسابك ورصيدك محفوظان ولن يتأثرا",en:"Your account and balance are safe and will not be affected",fr:"Votre compte et votre solde sont en sécurité et ne seront pas affectés",es:"Tu cuenta y tu saldo están a salvo y no se verán afectados",de:"Konto und Guthaben sind sicher und bleiben unverändert",tr:"Hesabınız ve bakiyeniz güvende, etkilenmeyecek",pt:"A sua conta e o seu saldo estão seguros e não serão afetados",ru:"Ваш аккаунт и баланс в безопасности и не пострадают",zh:"您的账户和余额安全无虞，不会受影响",ja:"アカウントと残高は安全で、影響はありません",hi:"आपका खाता और बैलेंस सुरक्षित हैं और प्रभावित नहीं होंगे"},
    go:     {ar:"تنزيل النسخة الجديدة",en:"Download the new version",fr:"Télécharger la nouvelle version",es:"Descargar la nueva versión",de:"Neue Version herunterladen",tr:"Yeni sürümü indir",pt:"Descarregar a nova versão",ru:"Скачать новую версию",zh:"下载新版本",ja:"新しいバージョンをダウンロード",hi:"नया संस्करण डाउनलोड करें"},
    opens:  {ar:"سيفتح المتصفح مباشرة عند الضغط",en:"The browser will open as soon as you tap",fr:"Le navigateur s'ouvrira dès que vous toucherez",es:"El navegador se abrirá en cuanto pulses",de:"Der Browser öffnet sich sofort beim Tippen",tr:"Dokunduğunuz anda tarayıcı açılacaktır",pt:"O navegador abrirá assim que tocar",ru:"Браузер откроется сразу после нажатия",zh:"点按后浏览器将立即打开",ja:"タップするとすぐにブラウザーが開きます",hi:"दबाते ही ब्राउज़र खुल जाएगा"},
    later:  {ar:"ذكّرني لاحقاً",en:"Remind me later",fr:"Me le rappeler plus tard",es:"Recordármelo más tarde",de:"Später erinnern",tr:"Daha sonra hatırlat",pt:"Lembrar-me mais tarde",ru:"Напомнить позже",zh:"稍后提醒我",ja:"後で通知する",hi:"बाद में याद दिलाएँ"}
  };
  function lang() {
    try {
      var v = String(localStorage.getItem("fxmt-lang-choice") ||
        localStorage.getItem("fxmt-wallet-language") ||
        document.documentElement.lang || "ar").toLowerCase().split(/[-_]/)[0];
      return FXMT_LANGS.indexOf(v) > -1 ? v : "ar";
    } catch (e) { return "ar"; }
  }
  function t(key) { var m = I18N[key] || {}; return m[lang()] || m.en || key; }
  function theme() {
    var th = document.documentElement.getAttribute("data-assets-theme");
    if (th === "light" || th === "dark") return th;
    try { return matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"; }
    catch (e) { return "dark"; }
  }

  var SNOOZE_KEY = "fxmt-transition-announce-snooze-until";
  var shownThisSession = false;
  var checking = false;
  function snoozeUntil() {
    try { return parseInt(localStorage.getItem(SNOOZE_KEY) || "0", 10) || 0; }
    catch (e) { return 0; }
  }
  function snooze(hours) {
    try { localStorage.setItem(SNOOZE_KEY, String(Date.now() + hours * 3600000)); } catch (e) {}
  }

  var SOURCES = [
    "https://cdn.jsdelivr.net/gh/compsaan/FXMTGlobal@main/app-download.json",
    "https://raw.githubusercontent.com/compsaan/FXMTGlobal/main/app-download.json"
  ];
  function fetchJson(url, ms) {
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms) : null;
    return fetch(url + "?t=" + Date.now(), {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      return r.ok ? r.json() : null;
    }).catch(function () {
      if (timer) clearTimeout(timer);
      return null;
    });
  }

  function close(remindHours) {
    if (window.__fxmtBackStack) window.__fxmtBackStack.remove("fxmt-transition");
    var d = document.getElementById("fxmt-transition");
    if (remindHours) snooze(remindHours);
    if (!d) return;
    d.classList.add("closing");
    setTimeout(function () { d.remove(); }, 230);
  }

  function openDownloadPage() {
    var url = fxmtDownloadPageUrl(lang(), theme());
    /* Snooze before leaving: if the user returns without finishing, the
       announcement comes back later instead of nagging immediately. */
    snooze(12);
    close(0);
    var UP = Cap.Plugins && Cap.Plugins.FxmtUpdate;
    if (UP && UP.openExternal) { UP.openExternal({ url: url }).catch(function () {}); return; }
    var win = null;
    try { win = window.open(url, "_system"); } catch (e) {}
    if (!win) {
      var Browser = Cap.Plugins && Cap.Plugins.Browser;
      if (Browser && Browser.open) Browser.open({ url: url }).catch(function () {});
    }
  }

  function renderText(d) {
    d.dir = lang() === "ar" ? "rtl" : "ltr";
    d.lang = lang();
    d.querySelector("h2").textContent = t("title");
    d.querySelector(".body").textContent = t("body");
    d.querySelector(".s1").textContent = t("step1");
    d.querySelector(".s2").textContent = t("step2");
    d.querySelector(".s3").textContent = t("step3");
    d.querySelector(".safe").textContent = t("safe");
    d.querySelector(".go-tx").textContent = t("go");
    d.querySelector(".opens").textContent = t("opens");
    d.querySelector(".later").textContent = t("later");
  }

  function show() {
    if (document.getElementById("fxmt-transition")) return;
    shownThisSession = true;
    var d = document.createElement("div");
    d.id = "fxmt-transition";
    d.setAttribute("data-no-translate", "");
    d.innerHTML =
      '<div class="card" role="dialog" aria-modal="true" aria-labelledby="fxmt-transition-title">' +
        '<div class="shield" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none">' +
          '<path d="M12 2.6 20 5.4v5.4c0 5-3.4 8.9-8 10.6C7.4 19.7 4 15.8 4 10.8V5.4L12 2.6Z" fill="#fff"/>' +
          '<path d="m8.6 11.8 2.3 2.3 4.5-4.7" stroke="#9355e8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg></div>' +
        '<h2 id="fxmt-transition-title"></h2>' +
        '<p class="body"></p>' +
        '<ol class="steps">' +
          '<li><span class="n">1</span><span class="s1"></span></li>' +
          '<li><span class="n">2</span><span class="s2"></span></li>' +
          '<li><span class="n">3</span><span class="s3"></span></li>' +
        '</ol>' +
        '<p class="safe"></p>' +
        '<button type="button" class="go">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 13.5V19a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 19V7a1.5 1.5 0 0 1 1.5-1.5H11"/>' +
          '</svg><span class="go-tx"></span>' +
        '</button>' +
        '<p class="opens"></p>' +
        '<button type="button" class="later"></button>' +
      '</div>';
    renderText(d);
    document.body.appendChild(d);
    /* Back closes for this session only (no snooze): it returns on the
       next cold open. "Remind me later" snoozes 24h. Tapping outside
       does nothing, so the announcement is never lost by accident. */
    if (window.__fxmtBackStack) {
      window.__fxmtBackStack.push("fxmt-transition", function () { close(0); },
        function () { return d.isConnected; });
    }
    d.querySelector(".go").onclick = openDownloadPage;
    d.querySelector(".later").onclick = function () { close(24); };
    try {
      new MutationObserver(function () {
        if (d.isConnected) renderText(d);
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "data-assets-theme"] });
    } catch (e) {}
  }

  function busy() {
    return !!document.getElementById("fxmt-transition") ||
      !!document.getElementById("fxmt-update") ||
      !!document.getElementById("fxmt-dl") ||
      !!document.getElementById("fxmt-startup");
  }
  function maybeShow() {
    if (shownThisSession || checking || document.hidden) return;
    if (fxmtSnoozed(Date.now(), snoozeUntil())) return;
    if (busy()) { setTimeout(maybeShow, 5000); return; }
    checking = true;
    Promise.all(SOURCES.map(function (u) { return fetchJson(u, 8000); }))
      .then(function (infos) {
        checking = false;
        var ready = infos.some(function (info) { return fxmtTransitionReady(CURRENT, info); });
        if (ready && !shownThisSession && !document.hidden && !busy()) show();
      })
      .catch(function () { checking = false; });
  }
  setTimeout(maybeShow, 2500);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) setTimeout(maybeShow, 800);
  });
})();
</script>
<script id="fxmt-android-back">
(function(){
  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;
  // Inside the APK the welcome "download the app" button must never show;
  // it stays for browser/link visitors only.
  var hideStyle = document.createElement('style');
  hideStyle.id = 'fxmt-hide-download-in-app';
  hideStyle.textContent = '#downloadAppButton{display:none!important}';
  (document.head || document.documentElement).appendChild(hideStyle);
  var App = Cap.Plugins && Cap.Plugins.App;
  if (!App || !App.addListener) return;
  var lastRootPress = 0;
  // Actual rendered visibility, not offsetParent: position:fixed layers
  // (e.g. the sync page and its log modal) report offsetParent === null
  // even while fully on screen, so the old check missed them and the
  // back handler treated them as root and exited on a double press.
  function visible(el){
    if (!el) return false;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
    if (parseFloat(cs.opacity) === 0) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function toast(){
    var t = document.getElementById('fxmt-exit-toast');
    if (!t){ t = document.createElement('div'); t.id='fxmt-exit-toast'; document.body.appendChild(t); }
    t.textContent='اضغط مرة أخرى للخروج';
    t.classList.add('show');
    setTimeout(function(){ t.classList.remove('show'); }, 2000);
  }
  // Unified back stack only: the platform registers every open layer
  // (auth, wizard, legal, menus, wallet/deposit/withdraw/transfer,
  // bell, sessions, chart windows, ...) and pop() drops stale entries,
  // returning true only when the live top layer handled the press.
  // No fixed selector list and no special cases here. The offline
  // capsule is deliberately never registered, so it cannot swallow
  // a back press. Any real interaction cancels a pending root-exit.
  ['pointerdown','touchstart','keydown','input'].forEach(function(ev){
    document.addEventListener(ev, function(){ lastRootPress = 0; }, true);
  });
  App.addListener('backButton', function(){
    var lock = document.getElementById('fxmtAppLockOverlay');
    if (lock && !lock.hidden) { lastRootPress = 0; return; }
    var handled = false;
    try {
      handled = !!(window.__fxmtBackStack && window.__fxmtBackStack.pop());
    } catch (e) { handled = false; }
    if (handled) { lastRootPress = 0; return; }
    var home = document.querySelector('[data-nav="Home"]');
    var active = document.querySelector('.nav-item.is-active, [data-nav][aria-current="page"]');
    var atHome = !!(home && visible(home) && active === home);
    var loggedIn = false;
    try { loggedIn = !!localStorage.getItem('fxmt-current-user-v1'); } catch (e) {}
    var atWelcome = !loggedIn && !(home && visible(home));
    if (!atHome && !atWelcome) {
      // Non-root screen with no registered layer: one platform step.
      lastRootPress = 0; window.history.back(); return;
    }
    // Root (welcome or Home): exit only on a second press within 2s.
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
  // Unified bell: the new platform defines window.__fxmtBellUnified and
  // html[data-fxmt-bell-unified="2"] and fetches/counts/marks-read
  // itself. When present this injection must not fetch getNotifications,
  // add to its badge count, intercept the bell click, or open the old
  // Arabic #fxmt-center; the fallback below runs only without it.
  function bellUnified(){
    try { return window.__fxmtBellUnified || null; } catch (e) { return null; }
  }
  function bellIsUnified(){
    try {
      return !!bellUnified() ||
        document.documentElement.getAttribute('data-fxmt-bell-unified') === '2';
    } catch (e) { return false; }
  }
  function bellUnifiedRefresh(){
    var u = bellUnified();
    if (u && u.refresh) { try { u.refresh(); } catch (e) {} return true; }
    return false;
  }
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
    // Unified platform bell refreshes itself; fallback fetches its own.
    setTimeout(function(){
      if (bellIsUnified()) bellUnifiedRefresh();
      else fetchBell();
    }, 1500);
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
    if (old) { if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-admin-push'); old.remove(); }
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
    if(window.__fxmtBackStack)window.__fxmtBackStack.push('fxmt-admin-push',function adminBack(){var b=wrap.querySelector('#fxmtApSend');if(b&&b.disabled){if(window.__fxmtBackStack)window.__fxmtBackStack.push('fxmt-admin-push',adminBack,function(){return wrap.isConnected;});return;}var c=wrap.querySelector('#fxmtApCancel');if(c)c.click();},function(){return wrap.isConnected;});
    var target = 'all';
    var allBtn = wrap.querySelector('#fxmtApAll'), someBtn = wrap.querySelector('#fxmtApSome');
    var usersWrap = wrap.querySelector('#fxmtApUsersWrap');
    allBtn.onclick = function(){ target = 'all'; allBtn.classList.add('on'); someBtn.classList.remove('on'); usersWrap.style.display = 'none'; };
    someBtn.onclick = function(){ target = 'some'; someBtn.classList.add('on'); allBtn.classList.remove('on'); usersWrap.style.display = ''; };
    wrap.querySelector('#fxmtApSecret').value = lsGet(ADMIN_SECRET_KEY);
    wrap.querySelector('#fxmtApCancel').onclick = function(){ if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-admin-push'); wrap.remove(); };
    wrap.addEventListener('click', function(e){ if (e.target === wrap){ if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-admin-push'); wrap.remove(); } });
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
            if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-admin-push');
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
      bellMarkTimer = null, bellUnifiedCleaned = false;
  // If the unified interface appears after fallback pieces were added,
  // remove them once so there is exactly one bell source/count/center.
  function cleanupUnifiedBell(){
    if (!bellIsUnified() || bellUnifiedCleaned) return bellIsUnified();
    bellUnifiedCleaned = true;
    if (window.__fxmtBackStack) window.__fxmtBackStack.remove('fxmt-center');
    var center = document.getElementById('fxmt-center');
    if (center) center.remove();
    var row = document.getElementById('fxmtCenterRow');
    if (row) row.remove();
    var ours = document.querySelectorAll('.fxmt-server-notif');
    for (var i = 0; i < ours.length; i++) ours[i].remove();
    bellItems = []; bellUnread = 0; centerOpenId = '';
    return true;
  }
  function bellEsc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function stripNotifEmoji(s){
    return String(s == null ? '' : s)
      .replace(/[\\u{1F000}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{FE0F}\\u{200D}]/gu, '')
      .replace(/\\s{2,}/g, ' ').trim();
  }
  function bellStyles(){
    if (document.getElementById('fxmt-bell-style')) return;
    var st = document.createElement('style'); st.id = 'fxmt-bell-style';
    st.textContent =
      '#notificationList .account-notification-item{border:0!important;border-bottom:1px solid rgba(127,140,160,.35)!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;grid-template-columns:minmax(0,1fr) 7px!important}' +
      '#notificationList .account-notification-icon{display:none!important}' +
      '.fxmt-server-notif{padding:9px 2px!important;gap:8px!important}' +
      '.fxmt-server-notif .account-notification-title{white-space:normal;text-overflow:clip;font-size:13px!important;line-height:1.35!important}' +
      '.fxmt-server-notif .account-notification-meta{display:block}' +
      '.fxmt-server-notif .account-notification-description{display:block;white-space:normal;word-break:break-word;font-size:12px!important;line-height:1.4!important;opacity:.85}' +
      '.fxmt-server-notif .fxmt-notif-date{display:block;margin-top:1px;opacity:.65;font-size:11px!important}' +
      '.fxmt-price-up{color:#16a34a!important}.fxmt-price-down{color:#dc2626!important}';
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
      return new Intl.DateTimeFormat(fxmtLang(), { dateStyle: 'medium', timeStyle: 'short' }).format(d);
    } catch (e) { return d.toLocaleString(); }
  }
  function bellItemHtml(n){
    var type = String(n.type || 'general').replace(/[^a-z-]/gi, '');
    var cleanTitle = stripNotifEmoji(n.title);
    var priceClass = /-\\s*\\d+(?:\\.\\d+)?\\s*%/.test(cleanTitle) ? ' fxmt-price-down' :
      (/\\+\\s*\\d+(?:\\.\\d+)?\\s*%/.test(cleanTitle) ? ' fxmt-price-up' : '');
    return '<button class="account-notification-item fxmt-server-notif' +
      (n.read ? ' is-read' : '') + '" type="button" data-server-id="' + bellEsc(n.id) + '">' +
      '<span class="account-notification-copy">' +
      '<span class="account-notification-title' + priceClass + '">' + bellEsc(cleanTitle) + '</span>' +
      '<span class="account-notification-meta">' +
      '<span class="account-notification-description">' + bellEsc(stripNotifEmoji(n.body)) + '</span>' +
      '<span class="fxmt-notif-date">' + bellEsc(bellDate(n.createdAt)) + '</span>' +
      '</span></span>' +
      '<span class="account-notification-unread" aria-hidden="true"></span></button>';
  }
  function renderBell(){
    if (bellIsUnified()) return;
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
    if (bellIsUnified()) return;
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
    if (bellIsUnified() || bellApplying || bellReconcileQueued) return;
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
    if (bellIsUnified()) return;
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
    if (cleanupUnifiedBell()) return Promise.resolve();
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
    if (bellIsUnified() || !loggedIn() || !bellUnread) return;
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
      '#fxmt-center h2{margin:0;font-size:19px;font-weight:900;flex:1;letter-spacing:-.2px;text-align:center}' +
      '#fxmt-center .x{flex:0 0 44px;width:44px;height:44px;border-radius:50%;border:1px solid rgba(218,139,255,.38);background:linear-gradient(145deg,rgba(139,61,255,.32),rgba(233,63,216,.16));color:#f3d9ff;box-shadow:0 4px 14px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s ease,background .12s ease}#fxmt-center .x:active{transform:scale(.92)}#fxmt-center .x svg{display:block}' +
      '#fxmt-center .readall{border:0;background:none;color:#e9b8ff;font-weight:800;font-size:13px;font-family:inherit}' +
      '#fxmt-center .chips{display:flex;gap:20px;overflow-x:auto;padding:8px 2px 0;scrollbar-width:none}' +
      '#fxmt-center .chip{flex:0 0 auto;border:0;border-bottom:2px solid transparent;background:none;color:inherit;opacity:.68;border-radius:0;padding:6px 1px 8px;font-size:13px;font-weight:800;font-family:inherit}' +
      '#fxmt-center .chip.on{background:none;border-bottom-color:#c084fc;color:#e9b8ff;opacity:1}' +
      '#fxmt-center .list{overflow-y:auto;padding:2px 16px calc(20px + env(safe-area-inset-bottom));flex:1 1 auto;min-height:0;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}' +
      '#fxmt-center .item{width:100%;text-align:right;display:flex;gap:8px;padding:9px 2px;border:0;border-bottom:1px solid rgba(218,139,255,.34);background:transparent;color:inherit;border-radius:0;margin:0;font-family:inherit;box-sizing:border-box;box-shadow:none}' +
      '#fxmt-center .item.unread{background:transparent}' +
      '#fxmt-center .ic{display:none!important}' +
      '#fxmt-center .copy{flex:1;min-width:0}' +
      '#fxmt-center .t{display:block;font-weight:900;font-size:13.5px;line-height:1.35}' +
      '#fxmt-center .b{font-size:12px;line-height:1.45;opacity:.86;word-break:break-word;margin-top:1px}' +
      '#fxmt-center .d{font-size:11px;opacity:.62;margin:0 0 1px}' +
      '#fxmt-center .dot{flex:0 0 8px;width:8px;height:8px;border-radius:50%;background:#2f7bff;margin-top:5px}' +
      '#fxmt-center .detail{margin-top:6px;padding-top:0;border-top:0}' +
      '#fxmt-center .linkbtn{display:inline-block;margin-top:9px;color:#7cc4ff;font-weight:800;font-size:13.5px;text-decoration:underline;text-underline-offset:3px;word-break:break-all}' +
      '#fxmt-center .fxmt-price-up{color:#22c55e!important}#fxmt-center .fxmt-price-down{color:#ef4444!important}' +
      '#fxmt-center .empty{text-align:center;opacity:.65;padding:34px 0;font-size:14px}' +
      'html[data-assets-theme="light"] #fxmt-center{background:#fff}' +
      'html[data-assets-theme="light"] #fxmt-center .sheet{color:#111;background:#fff}' +
      'html[data-assets-theme="light"] #fxmt-center .top{background:#fff;border-bottom-color:#eceef0}' +
      'html[data-assets-theme="light"] #fxmt-center .x{border-color:#dbe6ff;background:linear-gradient(145deg,#eef3ff,#e2ebff);color:#0147ff;box-shadow:0 3px 10px rgba(1,71,255,.13),inset 0 1px 0 #fff}' +
      'html[data-assets-theme="light"] #fxmt-center .readall{color:#0147ff}' +
      'html[data-assets-theme="light"] #fxmt-center .chip{background:none}' +
      'html[data-assets-theme="light"] #fxmt-center .chip.on{background:none;color:#0147ff;border-bottom-color:#0147ff}' +
      'html[data-assets-theme="light"] #fxmt-center .item{border-bottom-color:#d9dee6;background:transparent;box-shadow:none}' +
      'html[data-assets-theme="light"] #fxmt-center .item.unread{background:transparent}' +
      'html[data-assets-theme="light"] #fxmt-center .ic{display:none!important}' +
      'html[data-assets-theme="light"] #fxmt-center .dot{background:#0147ff}' +
      'html[data-assets-theme="light"] #fxmt-center .detail{border-top:0}' +
      'html[data-assets-theme="light"] #fxmt-center .linkbtn{color:#0147ff}' +
      '#fxmtCenterBadge{background:#e93fd8;color:#fff;border-radius:999px;min-width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;padding:0 6px}' +
      'html[data-assets-theme="light"] #fxmtCenterBadge{background:#0147ff}';
    document.head.appendChild(st);
  }
  function fxmtLang(){
    try {
      var v = String(localStorage.getItem('fxmt-lang-choice') ||
        localStorage.getItem('fxmt-wallet-language') ||
        document.documentElement.lang || 'ar').toLowerCase().split(/[-_]/)[0];
      return ['ar','en','fr','es','de','tr','pt','ru','zh','ja','hi'].indexOf(v) > -1 ? v : 'ar';
    } catch (e) { return 'ar'; }
  }
  // Type labels render directly in the chosen language. They sit inside a
  // concatenated meta line («label · date»), where text-node translation
  // raced the platform dictionary and left «سعر Alert» in English mode.
  var CENTER_TYPE_LABELS = {
    deposit:{ar:'إيداع',en:'Deposit',fr:'Dépôt',es:'Depósito',de:'Einzahlung',tr:'Yatırma',pt:'Depósito',ru:'Пополнение',zh:'存款',ja:'入金',hi:'जमा'},
    withdraw:{ar:'سحب',en:'Withdrawal',fr:'Retrait',es:'Retiro',de:'Auszahlung',tr:'Çekme',pt:'Saque',ru:'Вывод',zh:'提现',ja:'出金',hi:'निकासी'},
    transfer:{ar:'تحويل داخلي',en:'Internal transfer',fr:'Transfert interne',es:'Transferencia interna',de:'Interne Überweisung',tr:'İç transfer',pt:'Transferência interna',ru:'Внутренний перевод',zh:'内部转账',ja:'内部送金',hi:'आंतरिक स्थानांतरण'},
    transactions:{ar:'معاملة',en:'Transaction',fr:'Transaction',es:'Transacción',de:'Transaktion',tr:'İşlem',pt:'Transação',ru:'Транзакция',zh:'交易',ja:'取引',hi:'लेनदेन'},
    verification:{ar:'توثيق',en:'Verification',fr:'Vérification',es:'Verificación',de:'Verifizierung',tr:'Doğrulama',pt:'Verificação',ru:'Верификация',zh:'身份验证',ja:'本人確認',hi:'सत्यापन'},
    login:{ar:'تسجيل دخول',en:'Login',fr:'Connexion',es:'Inicio de sesión',de:'Anmeldung',tr:'Giriş',pt:'Login',ru:'Вход',zh:'登录',ja:'ログイン',hi:'लॉगिन'},
    security:{ar:'أمان',en:'Security',fr:'Sécurité',es:'Seguridad',de:'Sicherheit',tr:'Güvenlik',pt:'Segurança',ru:'Безопасность',zh:'安全',ja:'セキュリティ',hi:'सुरक्षा'},
    session:{ar:'جلسة تزامن',en:'Sync session',fr:'Session de synchronisation',es:'Sesión de sincronización',de:'Sync-Sitzung',tr:'Senkronizasyon oturumu',pt:'Sessão de sincronização',ru:'Сессия синхронизации',zh:'同步场次',ja:'同期セッション',hi:'सिंक सत्र'},
    price:{ar:'تنبيه سعر',en:'Price alert',fr:'Alerte de prix',es:'Alerta de precio',de:'Preisalarm',tr:'Fiyat uyarısı',pt:'Alerta de preço',ru:'Оповещение о цене',zh:'价格提醒',ja:'価格アラート',hi:'मूल्य अलर्ट'},
    general:{ar:'إشعار عام',en:'General notification',fr:'Notification générale',es:'Notificación general',de:'Allgemeine Benachrichtigung',tr:'Genel bildirim',pt:'Notificação geral',ru:'Общее уведомление',zh:'一般通知',ja:'一般通知',hi:'सामान्य सूचना'}
  };
  CENTER_TYPE_LABELS.identity = CENTER_TYPE_LABELS.verification;
  CENTER_TYPE_LABELS.sessions = CENTER_TYPE_LABELS.session;
  CENTER_TYPE_LABELS.prices = CENTER_TYPE_LABELS.price;
  function centerTypeLabel(type){
    var m = CENTER_TYPE_LABELS[type] || CENTER_TYPE_LABELS.general;
    return m[fxmtLang()] || m.en;
  }

  var SHOW_MORE_I18N = {ar:'عرض المزيد',en:'Show more',fr:'Afficher plus',es:'Mostrar más',de:'Mehr anzeigen',tr:'Daha fazla göster',pt:'Mostrar mais',ru:'Показать ещё',zh:'显示更多',ja:'もっと見る',hi:'और दिखाएँ'};
  function openSessionsPage(){
    closeNotificationCenter();
    if (window.__fxmtOpenActiveDevices) {
      try {
        window.__fxmtOpenActiveDevices(null, { returnToBell: true });
        return;
      } catch (e) {}
    }
    var nav = document.querySelector('[data-nav="Account"]');
    if (nav) nav.click();
    setTimeout(function(){
      var btn = document.getElementById('accountActiveDevicesOpen');
      if (btn) btn.click();
    }, 350);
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
      var cleanTitle = stripNotifEmoji(n.title);
      var priceClass = /-\\s*\\d+(?:\\.\\d+)?\\s*%/.test(cleanTitle) ? ' fxmt-price-down' :
        (/\\+\\s*\\d+(?:\\.\\d+)?\\s*%/.test(cleanTitle) ? ' fxmt-price-up' : '');
      return '<button class="item' + (n.read ? '' : ' unread') + '" data-id="' +
        bellEsc(n.id) + '"><span class="copy">' +
        '<span class="d" style="display:block">' + bellEsc(centerTypeLabel(type)) +
        ' · ' + bellEsc(bellDate(n.createdAt)) + '</span>' +
        '<span class="t' + priceClass + '">' + bellEsc(cleanTitle) +
        '</span><span class="b" style="display:block">' + bellEsc(stripNotifEmoji(n.body)) + '</span>' +
        (type === 'login' ? '<span class="linkbtn" data-act="sessions">' +
          bellEsc(SHOW_MORE_I18N[fxmtLang()] || SHOW_MORE_I18N.en) + '</span>' : '') +
        (open ? '<span class="detail" style="display:block"><span class="b" style="display:block">' +
          linkifyBody(stripNotifEmoji(n.body)) + '</span><span class="d" style="display:block">' +
          bellEsc(bellDate(n.createdAt)) + '</span>' +
          (link ? '<span class="linkbtn" data-link="' + bellEsc(link) + '">' + bellEsc(centerLinkLabel(link)) + '</span>' : '') +
          '</span>' : '') +
        '</span>' + (n.read ? '' : '<span class="dot"></span>') + '</button>';
    }).join('');
    box.innerHTML = html + '</div></div>';
  }
  function closeNotificationCenter(){
    if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-center');
    var box = document.getElementById('fxmt-center');
    if (box) box.remove();
    centerOpenId = '';
  }
  function openNotificationCenter(eventId, data){
    if (cleanupUnifiedBell()) {
      bellUnifiedRefresh();
      var unifiedBellBtn = document.getElementById('notificationButton');
      if (unifiedBellBtn &&
          unifiedBellBtn.getAttribute('aria-expanded') !== 'true')
        unifiedBellBtn.click();
      return;
    }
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
          if (act.getAttribute('data-act') === 'sessions') { e.stopPropagation(); openSessionsPage(); return; }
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
    if(window.__fxmtBackStack)window.__fxmtBackStack.push('fxmt-center',function centerBack(){if(centerOpenId){centerOpenId='';renderCenter();if(window.__fxmtBackStack)window.__fxmtBackStack.push('fxmt-center',centerBack,function(){return box.isConnected;});}else closeNotificationCenter();},function(){return box.isConnected;});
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
    if (cleanupUnifiedBell()) return;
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
    if (bellIsUnified()) return;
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
    if (bellIsUnified()) { cleanupUnifiedBell(); return; }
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
    if (bellIsUnified()) { cleanupUnifiedBell(); return; }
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
      // Order after «تحميل التطبيق»: center (fallback only), toggle, admin.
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
        if ((bellIsUnified() || document.getElementById('fxmtCenterRow')) &&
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
    if (loggedIn() && !bellIsUnified()) {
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
    if (old) { if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-photo'); old.remove(); }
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
    if(window.__fxmtBackStack)window.__fxmtBackStack.push('fxmt-photo',function(){var c=wrap.querySelector('.cancel');if(c)c.click();},function(){return wrap.isConnected;});
    wrap.addEventListener('click', function(e){ if (e.target === wrap){ if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-photo'); wrap.remove(); } });
    wrap.querySelector('.cancel').onclick = function(){ if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-photo'); wrap.remove(); };
    wrap.querySelector('.gal').onclick = function(){ if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-photo'); wrap.remove(); input.click(); };
    wrap.querySelector('.cam').onclick = function(){ if(window.__fxmtBackStack)window.__fxmtBackStack.remove('fxmt-photo'); wrap.remove(); takePhoto(input); };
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
<style id="fxmt-app-offline-style">
#fxmt-offline-bar{display:none!important}
#fxmt-app-offline{position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;transform:translateX(-50%);z-index:2147483200;display:none;align-items:center;justify-content:center;gap:7px;box-sizing:border-box;max-width:calc(100vw - 24px);padding:5px 11px;background:rgba(17,24,39,.96);color:#fff;font:inherit;font-size:11.5px;font-weight:600;line-height:1.35;text-align:center;white-space:nowrap;border:1px solid rgba(255,255,255,.14);border-radius:999px;box-shadow:0 8px 28px rgba(15,23,42,.32);pointer-events:none}
html:not([data-assets-theme="light"]) #fxmt-app-offline{background:rgba(31,36,48,.96);border-color:rgba(255,255,255,.18);box-shadow:0 8px 28px rgba(0,0,0,.45)}
#fxmt-app-offline.on{display:flex;animation:fxmt-offline-in .3s ease-out}
</style>
<script id="fxmt-offline-app">
(function(){
  if(window.__fxmtAppOfflineInstalled)return;window.__fxmtAppOfflineInstalled=true;
  var TEXT={ar:"لا يتوفر الإنترنت",en:"No internet connection",fr:"Pas de connexion Internet",es:"Sin conexión a Internet",de:"Keine Internetverbindung",tr:"İnternet bağlantısı yok",pt:"Sem conexão com a Internet",ru:"Нет подключения к интернету",zh:"无互联网连接",ja:"インターネット接続がありません",hi:"इंटरनेट कनेक्शन नहीं है"};
  var offline=(typeof navigator!=="undefined"&&navigator.onLine===false),known=true,pendingNav=null,bar=null,barText=null;
  function lang(){var l="";try{l=localStorage.getItem("fxmt-lang-choice")||localStorage.getItem("fxmt-wallet-language")||"";}catch(e){}l=(l||document.documentElement.lang||navigator.language||"en").slice(0,2).toLowerCase();return TEXT[l]?l:"en";}
  // Deliberately not registered in __fxmtBackStack: back passes through.
  function ensure(){if(bar&&document.contains(bar))return bar;bar=document.createElement("div");bar.id="fxmt-app-offline";bar.setAttribute("role","alert");barText=document.createElement("span");bar.appendChild(barText);(document.body||document.documentElement).appendChild(bar);return bar;}
  function render(){var b=ensure();if(barText)barText.textContent=TEXT[lang()];b.classList.toggle("on",offline);try{document.documentElement.classList.toggle("fxmt-is-offline",offline);}catch(e){}}
  function setOffline(v){var was=offline;offline=!!v;known=true;render();if(was&&!offline&&pendingNav){var el=pendingNav;pendingNav=null;if(document.contains(el))setTimeout(function(){el.click();},30);}if(offline)pendingNav=null;}
  function probe(){setOffline(typeof navigator!=="undefined"&&navigator.onLine===false);}
  var BLOCK_IDS={notificationButton:1,profileAvatarButton:1,viewAllButton:1,viewWalletButton:1,depositButton:1,walletActionsHistoryButton:1,walletConvertButton:1,walletOverviewButton:1,walletWithdrawButton:1,accountActiveDevicesOpen:1,accountPasswordResetOpen:1,accountSecurityAuthenticatorOpen:1,fxmtCenterRow:1,fxmtAdminPushRow:1,syncLogOpen:1};
  function navTarget(e){
    var t=e.target;if(!t||!t.closest)return null;
    var nav=t.closest(".nav-item[data-nav]");
    if(nav){var active=document.querySelector(".nav-item.is-active");if(active&&active.dataset.nav===nav.dataset.nav)return null;return nav;}
    var act=t.closest(".action[data-action]");if(act)return act;
    var acc=t.closest("[data-account-action]");
    if(acc){var a=acc.dataset.accountAction;if(a==="personal"||a==="security"||a==="identity"||a==="referrals")return acc;return null;}
    var m=t.closest("[data-market-asset],[data-market-watch-asset]");if(m)return m;
    var idEl=t.closest("[id]");if(idEl&&BLOCK_IDS[idEl.id])return idEl;
    return null;
  }
  document.addEventListener("click",function(e){
    var target=navTarget(e);if(!target)return;
    if(offline){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();render();return;}
  },true);
  window.addEventListener("offline",function(){setOffline(true);});
  window.addEventListener("online",function(){setOffline(false);});
  document.addEventListener("visibilitychange",function(){if(!document.hidden)probe();});
  function boot(){probe();setInterval(render,1000);}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
  window.__fxmtAppOffline={probe:probe,isOffline:function(){return offline;}};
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
/* startup overlay removed */ html = html.replace(/<div[^>]*id="launchSplash"[\s\S]*?<\/div>\s*<\/div>/,""); html = html.replace("</head>",'<style>#launchSplash{display:none!important}</style></head>');
// --- Language: saved-choice guard + app-string translator (app copy only) ---
// fxmtAppStrings: ALL 118 Arabic literals injected by this file (74 plain +
// 44 HTML), each translated into en/fr/es/de/tr/pt/ru/zh/ja/hi. The old
// translator embedded only the 74 plain strings and matched whole text
// nodes, so every HTML literal (مركز الإشعارات, إرسال إشعار, update/admin/
// photo cards, placeholders, aria-labels) stayed Arabic in other languages.
// The translator below extracts text/attribute segments from the HTML
// literals too. («الوضع الداكن» is a platform row, not an injected string;
// it is the platform dictionary's job, not this table's.)
const fxmtAppStrings = {
  "إنشاء حساب": {"en": "Create account", "fr": "Créer un compte", "es": "Crear cuenta", "de": "Konto erstellen", "tr": "Hesap oluştur", "pt": "Criar conta", "ru": "Создать аккаунт", "zh": "创建账户", "ja": "アカウントを作成", "hi": "खाता बनाएँ"},
  "<div class=\"pct\">…</div><div class=\"mb\">جارٍ الاتصال…</div>": {"en": "<div class=\"pct\">…</div><div class=\"mb\">Connecting…</div>", "fr": "<div class=\"pct\">…</div><div class=\"mb\">Connexion…</div>", "es": "<div class=\"pct\">…</div><div class=\"mb\">Conectando…</div>", "de": "<div class=\"pct\">…</div><div class=\"mb\">Verbindung wird hergestellt…</div>", "tr": "<div class=\"pct\">…</div><div class=\"mb\">Bağlanıyor…</div>", "pt": "<div class=\"pct\">…</div><div class=\"mb\">Conectando…</div>", "ru": "<div class=\"pct\">…</div><div class=\"mb\">Подключение…</div>", "zh": "<div class=\"pct\">…</div><div class=\"mb\">正在连接…</div>", "ja": "<div class=\"pct\">…</div><div class=\"mb\">接続中…</div>", "hi": "<div class=\"pct\">…</div><div class=\"mb\">कनेक्ट हो रहा है…</div>"},
  "التحديث جاهز للتثبيت": {"en": "Update ready to install", "fr": "La mise à jour est prête à être installée", "es": "Actualización lista para instalar", "de": "Update bereit zur Installation", "tr": "Güncelleme yüklenmeye hazır", "pt": "A atualização está pronta para instalar", "ru": "Обновление готово к установке", "zh": "更新已准备好安装", "ja": "アップデートのインストール準備完了", "hi": "अपडेट इंस्टॉल के लिए तैयार है"},
  "</span> جاهز — ثبّته الآن أو لاحقاً.": {"en": "</span> Ready — install it now or later.", "fr": "</span> est prête — installez-la maintenant ou plus tard.", "es": "</span> lista — instálala ahora o más tarde.", "de": "</span> bereit — jetzt oder später installieren.", "tr": "</span> hazır — şimdi veya daha sonra yükleyin.", "pt": "</span> pronto — instale agora ou depois.", "ru": "</span> готово — установите сейчас или позже.", "zh": "</span> 已就绪 — 现在安装或稍后安装。", "ja": "</span> 準備完了 — 今すぐ、または後でインストールしてください。", "hi": "</span> तैयार है — इसे अभी या बाद में इंस्टॉल करें।"},
  "تم التنزيل بنجاح": {"en": "Downloaded successfully", "fr": "Téléchargement réussi", "es": "Descarga completada", "de": "Download erfolgreich", "tr": "Başarıyla indirildi", "pt": "Baixado com sucesso", "ru": "Загрузка завершена успешно", "zh": "下载成功", "ja": "ダウンロードが完了しました", "hi": "डाउनलोड सफल हुआ"},
  "<button class=\"main install\">تثبيت الآن</button><button class=\"ghost later\">لاحقاً</button>": {"en": "<button class=\"main install\">Install now</button><button class=\"ghost later\">Later</button>", "fr": "<button class=\"main install\">Installer maintenant</button><button class=\"ghost later\">Plus tard</button>", "es": "<button class=\"main install\">Instalar ahora</button><button class=\"ghost later\">Más tarde</button>", "de": "<button class=\"main install\">Jetzt installieren</button><button class=\"ghost later\">Später</button>", "tr": "<button class=\"main install\">Şimdi yükle</button><button class=\"ghost later\">Daha sonra</button>", "pt": "<button class=\"main install\">Instalar agora</button><button class=\"ghost later\">Depois</button>", "ru": "<button class=\"main install\">Установить сейчас</button><button class=\"ghost later\">Позже</button>", "zh": "<button class=\"main install\">立即安装</button><button class=\"ghost later\">稍后</button>", "ja": "<button class=\"main install\">今すぐインストール</button><button class=\"ghost later\">後で</button>", "hi": "<button class=\"main install\">अभी इंस्टॉल करें</button><button class=\"ghost later\">बाद में</button>"},
  "تعذر فتح مثبّت الحزم، اسمح بتثبيت التطبيقات لـ FXMT Global ثم حاول مجدداً": {"en": "Could not open the package installer. Allow app installs for FXMT Global, then try again", "fr": "Impossible d'ouvrir l'installateur de paquets ; autorisez l'installation d'applications pour FXMT Global, puis réessayez", "es": "No se pudo abrir el instalador de paquetes. Permite instalar apps para FXMT Global e inténtalo de nuevo", "de": "Paket-Installer konnte nicht geöffnet werden. Erlauben Sie FXMT Global die Installation von Apps und versuchen Sie es erneut", "tr": "Paket yükleyici açılamadı, FXMT Global için uygulama yüklemeye izin verin ve tekrar deneyin", "pt": "Não foi possível abrir o instalador de pacotes. Permita a instalação de aplicativos para o FXMT Global e tente novamente", "ru": "Не удалось открыть установщик пакетов. Разрешите установку приложений для FXMT Global и попробуйте ещё раз", "zh": "无法打开软件包安装程序，请允许 FXMT Global 安装应用，然后重试", "ja": "パッケージインストーラーを開けませんでした。FXMT Globalにアプリのインストールを許可してから、もう一度お試しください", "hi": "पैकेज इंस्टॉलर नहीं खुल सका, FXMT Global को ऐप इंस्टॉल करने की अनुमति दें, फिर कोशिश करें"},
  "جارٍ تنزيل التحديث": {"en": "Downloading update", "fr": "Téléchargement de la mise à jour", "es": "Descargando actualización", "de": "Update wird heruntergeladen", "tr": "Güncelleme indiriliyor", "pt": "Baixando a atualização", "ru": "Загрузка обновления", "zh": "正在下载更新", "ja": "アップデートをダウンロード中", "hi": "अपडेट डाउनलोड हो रहा है"},
  "</span> يُنزَّل في الخلفية — جاهز عند عودتك.": {"en": "</span> Downloading in the background — ready when you return.", "fr": "</span> se télécharge en arrière-plan — prête à votre retour.", "es": "</span> se descarga en segundo plano — lista cuando vuelvas.", "de": "</span> wird im Hintergrund heruntergeladen — bereit bei Ihrer Rückkehr.", "tr": "</span> arka planda indiriliyor — döndüğünüzde hazır olacak.", "pt": "</span> está sendo baixado em segundo plano — pronto quando você voltar.", "ru": "</span> загружается в фоновом режиме — будет готово к вашему возвращению.", "zh": "</span> 正在后台下载 — 您返回时即可就绪。", "ja": "</span> バックグラウンドでダウンロード中 — 戻ったときに準備完了です。", "hi": "</span> पृष्ठभूमि में डाउनलोड हो रहा है — आपके लौटने पर तैयार होगा।"},
  "<button class=\"main hide\">متابعة بالخلفية</button><button class=\"ghost cancel\">إلغاء التنزيل</button>": {"en": "<button class=\"main hide\">Continue in background</button><button class=\"ghost cancel\">Cancel download</button>", "fr": "<button class=\"main hide\">Continuer en arrière-plan</button><button class=\"ghost cancel\">Annuler le téléchargement</button>", "es": "<button class=\"main hide\">Continuar en segundo plano</button><button class=\"ghost cancel\">Cancelar descarga</button>", "de": "<button class=\"main hide\">Im Hintergrund fortfahren</button><button class=\"ghost cancel\">Download abbrechen</button>", "tr": "<button class=\"main hide\">Arka planda devam et</button><button class=\"ghost cancel\">İndirmeyi iptal et</button>", "pt": "<button class=\"main hide\">Continuar em segundo plano</button><button class=\"ghost cancel\">Cancelar download</button>", "ru": "<button class=\"main hide\">Продолжить в фоне</button><button class=\"ghost cancel\">Отменить загрузку</button>", "zh": "<button class=\"main hide\">在后台继续</button><button class=\"ghost cancel\">取消下载</button>", "ja": "<button class=\"main hide\">バックグラウンドで続行</button><button class=\"ghost cancel\">ダウンロードをキャンセル</button>", "hi": "<button class=\"main hide\">पृष्ठभूमि में जारी रखें</button><button class=\"ghost cancel\">डाउनलोड रद्द करें</button>"},
  "يستمر التنزيل في الخلفية": {"en": "Download continues in the background", "fr": "Le téléchargement continue en arrière-plan", "es": "La descarga continúa en segundo plano", "de": "Download läuft im Hintergrund weiter", "tr": "İndirme arka planda devam ediyor", "pt": "O download continua em segundo plano", "ru": "Загрузка продолжается в фоновом режиме", "zh": "下载将在后台继续", "ja": "ダウンロードはバックグラウンドで続行します", "hi": "डाउनलोड पृष्ठभूमि में जारी है"},
  "تم إلغاء التنزيل": {"en": "Download cancelled", "fr": "Téléchargement annulé", "es": "Descarga cancelada", "de": "Download abgebrochen", "tr": "İndirme iptal edildi", "pt": "Download cancelado", "ru": "Загрузка отменена", "zh": "下载已取消", "ja": "ダウンロードをキャンセルしました", "hi": "डाउनलोड रद्द कर दिया गया"},
  "متوقف مؤقتاً بانتظار الاتصال… سيستأنف تلقائياً": {"en": "Paused waiting for connection… will resume automatically", "fr": "En pause en attendant la connexion… il reprendra automatiquement", "es": "En pausa esperando conexión… se reanudará automáticamente", "de": "Pausiert, wartet auf Verbindung… wird automatisch fortgesetzt", "tr": "Bağlantı beklenerek duraklatıldı… otomatik olarak devam edecek", "pt": "Pausado aguardando conexão… será retomado automaticamente", "ru": "Приостановлено в ожидании подключения… возобновится автоматически", "zh": "已暂停，等待连接…将自动恢复", "ja": "接続待ちで一時停止中… 自動で再開します", "hi": "कनेक्शन की प्रतीक्षा में रुका है… अपने आप फिर शुरू होगा"},
  "تعذر تنزيل التحديث": {"en": "Could not download the update", "fr": "Impossible de télécharger la mise à jour", "es": "No se pudo descargar la actualización", "de": "Update konnte nicht heruntergeladen werden", "tr": "Güncelleme indirilemedi", "pt": "Não foi possível baixar a atualização", "ru": "Не удалось загрузить обновление", "zh": "无法下载更新", "ja": "アップデートをダウンロードできませんでした", "hi": "अपडेट डाउनलोड नहीं हो सका"},
  "تعذّر إكمال التنزيل في الخلفية. تحقق من اتصالك بالإنترنت وحاول مجدداً.": {"en": "Could not finish downloading in the background. Check your internet connection and try again.", "fr": "Impossible de terminer le téléchargement en arrière-plan. Vérifiez votre connexion Internet et réessayez.", "es": "No se pudo completar la descarga en segundo plano. Comprueba tu conexión a internet e inténtalo de nuevo.", "de": "Der Download im Hintergrund konnte nicht abgeschlossen werden. Prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.", "tr": "Arka planda indirme tamamlanamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.", "pt": "Não foi possível concluir o download em segundo plano. Verifique sua conexão com a internet e tente novamente.", "ru": "Не удалось завершить загрузку в фоновом режиме. Проверьте подключение к интернету и попробуйте ещё раз.", "zh": "无法在后台完成下载。请检查网络连接后重试。", "ja": "バックグラウンドでのダウンロードを完了できませんでした。インターネット接続を確認して、もう一度お試しください。", "hi": "पृष्ठभूमि डाउनलोड पूरा नहीं हो सका। अपना इंटरनेट कनेक्शन जाँचकर फिर कोशिश करें।"},
  "<button class=\"main retry\">إعادة المحاولة</button><button class=\"ghost close\">إغلاق</button>": {"en": "<button class=\"main retry\">Retry</button><button class=\"ghost close\">Close</button>", "fr": "<button class=\"main retry\">Réessayer</button><button class=\"ghost close\">Fermer</button>", "es": "<button class=\"main retry\">Reintentar</button><button class=\"ghost close\">Cerrar</button>", "de": "<button class=\"main retry\">Erneut versuchen</button><button class=\"ghost close\">Schließen</button>", "tr": "<button class=\"main retry\">Tekrar dene</button><button class=\"ghost close\">Kapat</button>", "pt": "<button class=\"main retry\">Tentar novamente</button><button class=\"ghost close\">Fechar</button>", "ru": "<button class=\"main retry\">Повторить</button><button class=\"ghost close\">Закрыть</button>", "zh": "<button class=\"main retry\">重试</button><button class=\"ghost close\">关闭</button>", "ja": "<button class=\"main retry\">再試行</button><button class=\"ghost close\">閉じる</button>", "hi": "<button class=\"main retry\">फिर कोशिश करें</button><button class=\"ghost close\">बंद करें</button>"},
  "<h2 class=\"t\">جارٍ تنزيل التحديث</h2>": {"en": "<h2 class=\"t\">Downloading update</h2>", "fr": "<h2 class=\"t\">Téléchargement de la mise à jour</h2>", "es": "<h2 class=\"t\">Descargando actualización</h2>", "de": "<h2 class=\"t\">Update wird heruntergeladen</h2>", "tr": "<h2 class=\"t\">Güncelleme indiriliyor</h2>", "pt": "<h2 class=\"t\">Baixando a atualização</h2>", "ru": "<h2 class=\"t\">Загрузка обновления</h2>", "zh": "<h2 class=\"t\">正在下载更新</h2>", "ja": "<h2 class=\"t\">アップデートをダウンロード中</h2>", "hi": "<h2 class=\"t\">अपडेट डाउनलोड हो रहा है</h2>"},
  "</span> يُنزَّل الآن — أبقِ التطبيق مفتوحاً.</p>": {"en": "</span> Downloading now — keep the app open.</p>", "fr": "</span> se télécharge maintenant — gardez l'application ouverte.</p>", "es": "</span> se está descargando ahora — mantén la app abierta.</p>", "de": "</span> wird jetzt heruntergeladen — lassen Sie die App geöffnet.</p>", "tr": "</span> şimdi indiriliyor — uygulamayı açık tutun.</p>", "pt": "</span> está sendo baixado agora — mantenha o aplicativo aberto.</p>", "ru": "</span> загружается сейчас — не закрывайте приложение.</p>", "zh": "</span> 正在下载 — 请保持应用打开。</p>", "ja": "</span> ダウンロード中です — アプリを開いたままにしてください。</p>", "hi": "</span> अभी डाउनलोड हो रहा है — ऐप खुला रखें।</p>"},
  "<div class=\"row\"><button class=\"ghost cancel\">إلغاء</button></div>": {"en": "<div class=\"row\"><button class=\"ghost cancel\">Cancel</button></div>", "fr": "<div class=\"row\"><button class=\"ghost cancel\">Annuler</button></div>", "es": "<div class=\"row\"><button class=\"ghost cancel\">Cancelar</button></div>", "de": "<div class=\"row\"><button class=\"ghost cancel\">Abbrechen</button></div>", "tr": "<div class=\"row\"><button class=\"ghost cancel\">İptal</button></div>", "pt": "<div class=\"row\"><button class=\"ghost cancel\">Cancelar</button></div>", "ru": "<div class=\"row\"><button class=\"ghost cancel\">Отмена</button></div>", "zh": "<div class=\"row\"><button class=\"ghost cancel\">取消</button></div>", "ja": "<div class=\"row\"><button class=\"ghost cancel\">キャンセル</button></div>", "hi": "<div class=\"row\"><button class=\"ghost cancel\">रद्द करें</button></div>"},
  "اكتمل التنزيل": {"en": "Download complete", "fr": "Téléchargement terminé", "es": "Descarga completada", "de": "Download abgeschlossen", "tr": "İndirme tamamlandı", "pt": "Download concluído", "ru": "Загрузка завершена", "zh": "下载完成", "ja": "ダウンロード完了", "hi": "डाउनलोड पूरा हुआ"},
  "اضغط «تثبيت الآن» لإكمال تحديث التطبيق.<br>إذا طلب الهاتف إذن تثبيت التطبيقات، اسمح لـ FXMT Global ثم ارجع واضغط تثبيت.": {"en": "Tap “Install now” to finish updating the app.<br>If your phone asks for permission to install apps, allow FXMT Global, then come back and tap Install.", "fr": "Appuyez sur « Installer maintenant » pour terminer la mise à jour de l'application.<br>Si le téléphone demande l'autorisation d'installer des applications, autorisez FXMT Global, puis revenez et appuyez sur Installer.", "es": "Toca «Instalar ahora» para completar la actualización de la app.<br>Si el teléfono pide permiso para instalar apps, permítelo para FXMT Global, vuelve y toca Instalar.", "de": "Tippen Sie auf „Jetzt installieren“, um das App-Update abzuschließen.<br>Wenn das Telefon nach der Erlaubnis zur App-Installation fragt, erlauben Sie sie FXMT Global, kehren Sie zurück und tippen Sie auf Installieren.", "tr": "Uygulama güncellemesini tamamlamak için «Şimdi yükle»ye dokunun.<br>Telefon uygulama yükleme izni isterse FXMT Global'e izin verin, ardından geri dönüp yükleye dokunun.", "pt": "Toque em “Instalar agora” para concluir a atualização do aplicativo.<br>Se o telefone pedir permissão para instalar aplicativos, permita para o FXMT Global, volte e toque em instalar.", "ru": "Нажмите «Установить сейчас», чтобы завершить обновление приложения.<br>Если телефон запросит разрешение на установку приложений, разрешите его для FXMT Global, затем вернитесь и нажмите «Установить».", "zh": "点按“立即安装”以完成应用更新。<br>如果手机要求授予安装应用的权限，请允许 FXMT Global，然后返回并点按安装。", "ja": "「今すぐインストール」をタップしてアプリのアップデートを完了してください。<br>スマートフォンでアプリのインストール許可を求められたら、FXMT Globalに許可してから戻り、インストールをタップしてください。", "hi": "ऐप अपडेट पूरा करने के लिए «अभी इंस्टॉल करें» दबाएँ।<br>यदि फ़ोन ऐप इंस्टॉल करने की अनुमति माँगे, तो FXMT Global को अनुमति दें, फिर वापस आकर इंस्टॉल दबाएँ।"},
  "<button class=\"main install\">تثبيت الآن</button><button class=\"ghost close\">إغلاق</button>": {"en": "<button class=\"main install\">Install now</button><button class=\"ghost close\">Close</button>", "fr": "<button class=\"main install\">Installer maintenant</button><button class=\"ghost close\">Fermer</button>", "es": "<button class=\"main install\">Instalar ahora</button><button class=\"ghost close\">Cerrar</button>", "de": "<button class=\"main install\">Jetzt installieren</button><button class=\"ghost close\">Schließen</button>", "tr": "<button class=\"main install\">Şimdi yükle</button><button class=\"ghost close\">Kapat</button>", "pt": "<button class=\"main install\">Instalar agora</button><button class=\"ghost close\">Fechar</button>", "ru": "<button class=\"main install\">Установить сейчас</button><button class=\"ghost close\">Закрыть</button>", "zh": "<button class=\"main install\">立即安装</button><button class=\"ghost close\">关闭</button>", "ja": "<button class=\"main install\">今すぐインストール</button><button class=\"ghost close\">閉じる</button>", "hi": "<button class=\"main install\">अभी इंस्टॉल करें</button><button class=\"ghost close\">बंद करें</button>"},
  "تعذر فتح مثبّت الحزم، جرّب التنزيل عبر المتصفح": {"en": "Could not open the package installer. Try downloading via the browser", "fr": "Impossible d'ouvrir l'installateur de paquets ; essayez de télécharger via le navigateur", "es": "No se pudo abrir el instalador de paquetes; prueba a descargar desde el navegador", "de": "Paket-Installer konnte nicht geöffnet werden. Versuchen Sie den Download über den Browser", "tr": "Paket yükleyici açılamadı, tarayıcı üzerinden indirmeyi deneyin", "pt": "Não foi possível abrir o instalador de pacotes. Tente baixar pelo navegador", "ru": "Не удалось открыть установщик пакетов, попробуйте загрузить через браузер", "zh": "无法打开软件包安装程序，请尝试通过浏览器下载", "ja": "パッケージインストーラーを開けませんでした。ブラウザからダウンロードをお試しください", "hi": "पैकेज इंस्टॉलर नहीं खुल सका, ब्राउज़र से डाउनलोड करने की कोशिश करें"},
  "حدث خطأ أثناء التنزيل، تحقق من اتصال الإنترنت وحاول مرة أخرى.": {"en": "An error occurred during download. Check your internet connection and try again.", "fr": "Une erreur s'est produite pendant le téléchargement ; vérifiez votre connexion Internet et réessayez.", "es": "Ocurrió un error durante la descarga. Comprueba tu conexión a internet e inténtalo de nuevo.", "de": "Beim Download ist ein Fehler aufgetreten. Prüfen Sie die Internetverbindung und versuchen Sie es erneut.", "tr": "İndirme sırasında bir hata oluştu, internet bağlantınızı kontrol edip tekrar deneyin.", "pt": "Ocorreu um erro durante o download. Verifique a conexão com a internet e tente novamente.", "ru": "Во время загрузки произошла ошибка. Проверьте подключение к интернету и попробуйте ещё раз.", "zh": "下载时出错，请检查网络连接后重试。", "ja": "ダウンロード中にエラーが発生しました。インターネット接続を確認して、もう一度お試しください。", "hi": "डाउनलोड के दौरान त्रुटि हुई, इंटरनेट कनेक्शन जाँचकर फिर कोशिश करें।"},
  "تنزيل عبر المتصفح": {"en": "Download via browser", "fr": "Télécharger via le navigateur", "es": "Descargar desde el navegador", "de": "Über Browser herunterladen", "tr": "Tarayıcı üzerinden indir", "pt": "Baixar pelo navegador", "ru": "Загрузить через браузер", "zh": "通过浏览器下载", "ja": "ブラウザからダウンロード", "hi": "ब्राउज़र से डाउनलोड करें"},
  "جارٍ الاتصال…": {"en": "Connecting…", "fr": "Connexion…", "es": "Conectando…", "de": "Verbindung wird hergestellt…", "tr": "Bağlanıyor…", "pt": "Conectando…", "ru": "Подключение…", "zh": "正在连接…", "ja": "接続中…", "hi": "कनेक्ट हो रहा है…"},
  "انتهت مهلة الاتصال": {"en": "Connection timed out", "fr": "Délai de connexion dépassé", "es": "Se agotó el tiempo de conexión", "de": "Verbindung abgelaufen", "tr": "Bağlantı zaman aşımına uğradı", "pt": "O tempo de conexão esgotou", "ru": "Время ожидания подключения истекло", "zh": "连接已超时", "ja": "接続がタイムアウトしました", "hi": "कनेक्शन का समय समाप्त हो गया"},
  "<span class=\"badge\">✦ تحديث جديد متاح</span>": {"en": "<span class=\"badge\">✦ New update available</span>", "fr": "<span class=\"badge\">✦ Nouvelle mise à jour disponible</span>", "es": "<span class=\"badge\">✦ Nueva actualización disponible</span>", "de": "<span class=\"badge\">✦ Neues Update verfügbar</span>", "tr": "<span class=\"badge\">✦ Yeni güncelleme mevcut</span>", "pt": "<span class=\"badge\">✦ Nova atualização disponível</span>", "ru": "<span class=\"badge\">✦ Доступно новое обновление</span>", "zh": "<span class=\"badge\">✦ 有新更新可用</span>", "ja": "<span class=\"badge\">✦ 新しいアップデートがあります</span>", "hi": "<span class=\"badge\">✦ नया अपडेट उपलब्ध है</span>"},
  "<h2>يوجد إصدار جديد</h2>": {"en": "<h2>A new version is available</h2>", "fr": "<h2>Une nouvelle version est disponible</h2>", "es": "<h2>Hay una nueva versión</h2>", "de": "<h2>Neue Version verfügbar</h2>", "tr": "<h2>Yeni bir sürüm var</h2>", "pt": "<h2>Há uma nova versão</h2>", "ru": "<h2>Доступна новая версия</h2>", "zh": "<h2>有新版本</h2>", "ja": "<h2>新しいバージョンがあります</h2>", "hi": "<h2>नया संस्करण उपलब्ध है</h2>"},
  "<p class=\"sub\">نسخة أحدث من تطبيق FXMT Global بانتظارك،<br>حمّلها وثبّتها فوق النسخة الحالية مباشرة.</p>": {"en": "<p class=\"sub\">A newer version of the FXMT Global app is waiting for you,<br>download and install it directly over the current version.</p>", "fr": "<p class=\"sub\">Une version plus récente de l'application FXMT Global vous attend,<br>téléchargez-la et installez-la directement par-dessus la version actuelle.</p>", "es": "<p class=\"sub\">Una versión más reciente de la app FXMT Global te espera,<br>descárgala e instálala directamente sobre la versión actual.</p>", "de": "<p class=\"sub\">Eine neuere Version der FXMT Global App wartet auf Sie,<br>laden Sie sie herunter und installieren Sie sie direkt über die aktuelle Version.</p>", "tr": "<p class=\"sub\">FXMT Global uygulamasının daha yeni bir sürümü sizi bekliyor,<br>indirin ve doğrudan mevcut sürümün üzerine yükleyin.</p>", "pt": "<p class=\"sub\">Uma versão mais recente do aplicativo FXMT Global está esperando por você,<br>baixe-a e instale-a diretamente sobre a versão atual.</p>", "ru": "<p class=\"sub\">Вас ждёт более новая версия приложения FXMT Global,<br>загрузите и установите её прямо поверх текущей версии.</p>", "zh": "<p class=\"sub\">FXMT Global 应用的新版本已准备好，<br>下载后直接覆盖安装到当前版本上即可。</p>", "ja": "<p class=\"sub\">FXMT Globalアプリの新しいバージョンが用意されています。<br>ダウンロードして、現在のバージョンにそのまま上書きインストールしてください。</p>", "hi": "<p class=\"sub\">FXMT Global ऐप का नया संस्करण आपका इंतज़ार कर रहा है,<br>इसे डाउनलोड करके सीधे वर्तमान संस्करण पर इंस्टॉल करें।</p>"},
  "<div class=\"vbox\"><small>إصدارك الحالي</small><b>v": {"en": "<div class=\"vbox\"><small>Your current version</small><b>v", "fr": "<div class=\"vbox\"><small>Votre version actuelle</small><b>v", "es": "<div class=\"vbox\"><small>Tu versión actual</small><b>v", "de": "<div class=\"vbox\"><small>Ihre aktuelle Version</small><b>v", "tr": "<div class=\"vbox\"><small>Mevcut sürümünüz</small><b>v", "pt": "<div class=\"vbox\"><small>Sua versão atual</small><b>v", "ru": "<div class=\"vbox\"><small>Ваша текущая версия</small><b>v", "zh": "<div class=\"vbox\"><small>您的当前版本</small><b>v", "ja": "<div class=\"vbox\"><small>現在のバージョン</small><b>v", "hi": "<div class=\"vbox\"><small>आपका वर्तमान संस्करण</small><b>v"},
  "<div class=\"vbox new\"><small>الإصدار الجديد</small><b>v": {"en": "<div class=\"vbox new\"><small>New version</small><b>v", "fr": "<div class=\"vbox new\"><small>Nouvelle version</small><b>v", "es": "<div class=\"vbox new\"><small>Nueva versión</small><b>v", "de": "<div class=\"vbox new\"><small>Neue Version</small><b>v", "tr": "<div class=\"vbox new\"><small>Yeni sürüm</small><b>v", "pt": "<div class=\"vbox new\"><small>Nova versão</small><b>v", "ru": "<div class=\"vbox new\"><small>Новая версия</small><b>v", "zh": "<div class=\"vbox new\"><small>新版本</small><b>v", "ja": "<div class=\"vbox new\"><small>新しいバージョン</small><b>v", "hi": "<div class=\"vbox new\"><small>नया संस्करण</small><b>v"},
  "<p class=\"note\">التحديث يدوي بالكامل، لن يتم أي شيء بدون ضغطك.</p>": {"en": "<p class=\"note\">Updating is fully manual; nothing will happen without your tap.</p>", "fr": "<p class=\"note\">La mise à jour est entièrement manuelle ; rien ne se fera sans votre appui.</p>", "es": "<p class=\"note\">La actualización es totalmente manual; no pasará nada sin que toques.</p>", "de": "<p class=\"note\">Das Update ist vollständig manuell; ohne Ihren Tipp geschieht nichts.</p>", "tr": "<p class=\"note\">Güncelleme tamamen manueldir, dokunmanız olmadan hiçbir şey yapılmaz.</p>", "pt": "<p class=\"note\">A atualização é totalmente manual; nada acontecerá sem o seu toque.</p>", "ru": "<p class=\"note\">Обновление полностью ручное: без вашего нажатия ничего не произойдёт.</p>", "zh": "<p class=\"note\">更新完全由您手动操作，未经您点按不会进行任何操作。</p>", "ja": "<p class=\"note\">アップデートは完全に手動です。タップしない限り何も行われません。</p>", "hi": "<p class=\"note\">अपडेट पूरी तरह मैन्युअल है, आपके दबाए बिना कुछ नहीं होगा।</p>"},
  "<button class=\"dl\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16\"/></svg>تحديث الآن</button>": {"en": "<button class=\"dl\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16\"/></svg>Update now</button>", "fr": "<button class=\"dl\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16\"/></svg>Mettre à jour maintenant</button>", "es": "<button class=\"dl\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16\"/></svg>Actualizar ahora</button>", "de": "<button class=\"dl\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16\"/></svg>Jetzt aktualisieren</button>", "tr": "<button class=\"dl\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16\"/></svg>Şimdi güncelle</button>", "pt": "<button class=\"dl\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16\"/></svg>Atualizar agora</button>", "ru": "<button class=\"dl\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16\"/></svg>Обновить сейчас</button>", "zh": "<button class=\"dl\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16\"/></svg>立即更新</button>", "ja": "<button class=\"dl\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16\"/></svg>今すぐアップデート</button>", "hi": "<button class=\"dl\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12M6.5 10.5L12 16l5.5-5.5M4 20h16\"/></svg>अभी अपडेट करें</button>"},
  "<button class=\"later\">ذكّرني لاحقاً</button>": {"en": "<button class=\"later\">Remind me later</button>", "fr": "<button class=\"later\">Me le rappeler plus tard</button>", "es": "<button class=\"later\">Recuérdame más tarde</button>", "de": "<button class=\"later\">Später erinnern</button>", "tr": "<button class=\"later\">Daha sonra hatırlat</button>", "pt": "<button class=\"later\">Lembrar depois</button>", "ru": "<button class=\"later\">Напомнить позже</button>", "zh": "<button class=\"later\">稍后提醒我</button>", "ja": "<button class=\"later\">後で通知</button>", "hi": "<button class=\"later\">मुझे बाद में याद दिलाएँ</button>"},
  "أحدث إصدار مثبت (": {"en": "Latest version installed (", "fr": "Dernière version installée (", "es": "Versión más reciente instalada (", "de": "Neueste Version installiert (", "tr": "En son sürüm yüklü (", "pt": "Versão mais recente instalada (", "ru": "Установлена последняя версия (", "zh": "已安装最新版本 (", "ja": "最新バージョンをインストール済み (", "hi": "नवीनतम संस्करण इंस्टॉल है ("},
  "تعذر التحقق من التحديثات، تحقق من الاتصال": {"en": "Could not check for updates. Check your connection", "fr": "Impossible de vérifier les mises à jour ; vérifiez la connexion", "es": "No se pudieron comprobar las actualizaciones; comprueba la conexión", "de": "Updates konnten nicht geprüft werden. Prüfen Sie die Verbindung", "tr": "Güncellemeler kontrol edilemedi, bağlantıyı kontrol edin", "pt": "Não foi possível verificar atualizações. Verifique a conexão", "ru": "Не удалось проверить обновления, проверьте подключение", "zh": "无法检查更新，请检查连接", "ja": "アップデートを確認できませんでした。接続を確認してください", "hi": "अपडेट की जाँच नहीं हो सकी, कनेक्शन जाँचें"},
  "اضغط مرة أخرى للخروج": {"en": "Press again to exit", "fr": "Appuyez à nouveau pour quitter", "es": "Toca de nuevo para salir", "de": "Erneut tippen, um zu beenden", "tr": "Çıkmak için tekrar dokunun", "pt": "Toque novamente para sair", "ru": "Нажмите ещё раз, чтобы выйти", "zh": "再次点按即可退出", "ja": "もう一度タップすると終了します", "hi": "बाहर निकलने के लिए फिर दबाएँ"},
  "[data-close], .modal-close, .drawer-close, [aria-label=\"إغلاق\"], [aria-label=\"Close\"]": {"en": "[data-close], .modal-close, .drawer-close, [aria-label=\"Close\"], [aria-label=\"Close\"]", "fr": "[data-close], .modal-close, .drawer-close, [aria-label=\"Fermer\"], [aria-label=\"Close\"]", "es": "[data-close], .modal-close, .drawer-close, [aria-label=\"Cerrar\"], [aria-label=\"Close\"]", "de": "[data-close], .modal-close, .drawer-close, [aria-label=\"Schließen\"], [aria-label=\"Close\"]", "tr": "[data-close], .modal-close, .drawer-close, [aria-label=\"Kapat\"], [aria-label=\"Close\"]", "pt": "[data-close], .modal-close, .drawer-close, [aria-label=\"Fechar\"], [aria-label=\"Close\"]", "ru": "[data-close], .modal-close, .drawer-close, [aria-label=\"Закрыть\"], [aria-label=\"Close\"]", "zh": "[data-close], .modal-close, .drawer-close, [aria-label=\"关闭\"], [aria-label=\"Close\"]", "ja": "[data-close], .modal-close, .drawer-close, [aria-label=\"閉じる\"], [aria-label=\"Close\"]", "hi": "[data-close], .modal-close, .drawer-close, [aria-label=\"बंद करें\"], [aria-label=\"Close\"]"},
  "تنبيهات الأسعار": {"en": "Price alerts", "fr": "Alertes de prix", "es": "Alertas de precios", "de": "Preisalarme", "tr": "Fiyat uyarıları", "pt": "Alertas de preço", "ru": "Оповещения о ценах", "zh": "价格提醒", "ja": "価格アラート", "hi": "मूल्य अलर्ट"},
  "إشعارات وصول الأسعار إلى الهدف": {"en": "Notifications when prices reach their target", "fr": "Notifications lorsque les prix atteignent l'objectif", "es": "Notificaciones cuando los precios alcancen el objetivo", "de": "Benachrichtigungen, wenn Preise das Ziel erreichen", "tr": "Fiyatların hedefe ulaşma bildirimleri", "pt": "Notificações quando os preços atingem a meta", "ru": "Уведомления о достижении ценой целевого уровня", "zh": "价格到达目标的通知", "ja": "価格が目標に到達したときの通知", "hi": "मूल्य के लक्ष्य तक पहुँचने की सूचनाएँ"},
  "الإيداع والسحب": {"en": "Deposits and withdrawals", "fr": "Dépôts et retraits", "es": "Depósitos y retiros", "de": "Einzahlung und Auszahlung", "tr": "Yatırma ve çekme", "pt": "Depósitos e saques", "ru": "Пополнение и вывод", "zh": "充值与提现", "ja": "入金と出金", "hi": "जमा और निकासी"},
  "إشعارات عمليات الإيداع والسحب": {"en": "Deposit and withdrawal notifications", "fr": "Notifications des opérations de dépôt et de retrait", "es": "Notificaciones de operaciones de depósito y retiro", "de": "Benachrichtigungen zu Ein- und Auszahlungen", "tr": "Yatırma ve çekme işlemi bildirimleri", "pt": "Notificações de operações de depósito e saque", "ru": "Уведомления об операциях пополнения и вывода", "zh": "充值和提现操作通知", "ja": "入金・出金取引の通知", "hi": "जमा और निकासी कार्यों की सूचनाएँ"},
  "جلسات التزامن": {"en": "Sync sessions", "fr": "Sessions de synchronisation", "es": "Sesiones de sincronización", "de": "Synchronisierungssitzungen", "tr": "Senkronizasyon oturumları", "pt": "Sessões de sincronização", "ru": "Сеансы синхронизации", "zh": "同步会话", "ja": "同期セッション", "hi": "सिंक सत्र"},
  "إشعارات بدء جلسات التزامن": {"en": "Sync session start notifications", "fr": "Notifications de début des sessions de synchronisation", "es": "Notificaciones de inicio de sesiones de sincronización", "de": "Benachrichtigungen zum Start von Synchronisierungssitzungen", "tr": "Senkronizasyon oturumu başlatma bildirimleri", "pt": "Notificações de início das sessões de sincronização", "ru": "Уведомления о начале сеансов синхронизации", "zh": "同步会话开始通知", "ja": "同期セッション開始の通知", "hi": "सिंक सत्र शुरू होने की सूचनाएँ"},
  "إشعارات عامة": {"en": "General notifications", "fr": "Notifications générales", "es": "Notificaciones generales", "de": "Allgemeine Benachrichtigungen", "tr": "Genel bildirimler", "pt": "Notificações gerais", "ru": "Общие уведомления", "zh": "一般通知", "ja": "一般通知", "hi": "सामान्य सूचनाएँ"},
  "أخبار وإعلانات FXMT Global": {"en": "FXMT Global news and announcements", "fr": "Actualités et annonces de FXMT Global", "es": "Noticias y anuncios de FXMT Global", "de": "Neuigkeiten und Ankündigungen von FXMT Global", "tr": "FXMT Global haberleri ve duyuruları", "pt": "Notícias e anúncios do FXMT Global", "ru": "Новости и объявления FXMT Global", "zh": "FXMT Global 新闻与公告", "ja": "FXMT Globalのニュースとお知らせ", "hi": "FXMT Global की खबरें और घोषणाएँ"},
  "<span class=\"account-menu-copy\"><strong>الإشعارات</strong>": {"en": "<span class=\"account-menu-copy\"><strong>Notifications</strong>", "fr": "<span class=\"account-menu-copy\"><strong>Notifications</strong>", "es": "<span class=\"account-menu-copy\"><strong>Notificaciones</strong>", "de": "<span class=\"account-menu-copy\"><strong>Benachrichtigungen</strong>", "tr": "<span class=\"account-menu-copy\"><strong>Bildirimler</strong>", "pt": "<span class=\"account-menu-copy\"><strong>Notificações</strong>", "ru": "<span class=\"account-menu-copy\"><strong>Уведомления</strong>", "zh": "<span class=\"account-menu-copy\"><strong>通知</strong>", "ja": "<span class=\"account-menu-copy\"><strong>通知</strong>", "hi": "<span class=\"account-menu-copy\"><strong>सूचनाएँ</strong>"},
  "جارٍ التحقق…": {"en": "Checking…", "fr": "Vérification…", "es": "Comprobando…", "de": "Wird geprüft…", "tr": "Kontrol ediliyor…", "pt": "Verificando…", "ru": "Проверка…", "zh": "正在检查…", "ja": "確認中…", "hi": "जाँच हो रही है…"},
  "متوقفة": {"en": "Off", "fr": "Désactivées", "es": "Desactivadas", "de": "Deaktiviert", "tr": "Durduruldu", "pt": "Desativadas", "ru": "Отключены", "zh": "已关闭", "ja": "オフ", "hi": "बंद है"},
  "مفعّلة": {"en": "On", "fr": "Activées", "es": "Activadas", "de": "Aktiviert", "tr": "Etkin", "pt": "Ativadas", "ru": "Включены", "zh": "已开启", "ja": "オン", "hi": "चालू है"},
  "غير مسموحة — فعّلها من إعدادات الهاتف": {"en": "Not allowed — enable them in phone settings", "fr": "Non autorisées — activez-les dans les paramètres du téléphone", "es": "No permitidas — actívalas en los ajustes del teléfono", "de": "Nicht erlaubt — aktivieren Sie sie in den Telefoneinstellungen", "tr": "İzin verilmiyor — telefon ayarlarından etkinleştirin", "pt": "Não permitidas — ative nas configurações do telefone", "ru": "Не разрешены — включите их в настройках телефона", "zh": "不允许 — 请在手机设置中开启", "ja": "許可されていません — スマートフォンの設定で有効にしてください", "hi": "अनुमति नहीं है — फ़ोन सेटिंग से चालू करें"},
  "تم إيقاف الإشعارات": {"en": "Notifications turned off", "fr": "Notifications désactivées", "es": "Notificaciones desactivadas", "de": "Benachrichtigungen deaktiviert", "tr": "Bildirimler kapatıldı", "pt": "Notificações desativadas", "ru": "Уведомления отключены", "zh": "通知已关闭", "ja": "通知をオフにしました", "hi": "सूचनाएँ बंद कर दी गईं"},
  "تم تفعيل الإشعارات": {"en": "Notifications turned on", "fr": "Notifications activées", "es": "Notificaciones activadas", "de": "Benachrichtigungen aktiviert", "tr": "Bildirimler etkinleştirildi", "pt": "Notificações ativadas", "ru": "Уведомления включены", "zh": "通知已开启", "ja": "通知をオンにしました", "hi": "सूचनाएँ चालू कर दी गईं"},
  "اسمح بالإشعارات من إعدادات الهاتف": {"en": "Allow notifications in phone settings", "fr": "Autorisez les notifications dans les paramètres du téléphone", "es": "Permite las notificaciones en los ajustes del teléfono", "de": "Erlauben Sie Benachrichtigungen in den Telefoneinstellungen", "tr": "Telefon ayarlarından bildirimlere izin verin", "pt": "Permita as notificações nas configurações do telefone", "ru": "Разрешите уведомления в настройках телефона", "zh": "请在手机设置中允许通知", "ja": "スマートフォンの設定で通知を許可してください", "hi": "फ़ोन सेटिंग से सूचनाओं की अनुमति दें"},
  "<div class=\"card\"><h2>إرسال إشعار</h2>": {"en": "<div class=\"card\"><h2>Send notification</h2>", "fr": "<div class=\"card\"><h2>Envoyer une notification</h2>", "es": "<div class=\"card\"><h2>Enviar notificación</h2>", "de": "<div class=\"card\"><h2>Benachrichtigung senden</h2>", "tr": "<div class=\"card\"><h2>Bildirim gönder</h2>", "pt": "<div class=\"card\"><h2>Enviar notificação</h2>", "ru": "<div class=\"card\"><h2>Отправить уведомление</h2>", "zh": "<div class=\"card\"><h2>发送通知</h2>", "ja": "<div class=\"card\"><h2>通知を送信</h2>", "hi": "<div class=\"card\"><h2>सूचना भेजें</h2>"},
  "<label>العنوان</label><input id=\"fxmtApTitle\" value=\"FXMT Global 🔔\">": {"en": "<label>Title</label><input id=\"fxmtApTitle\" value=\"FXMT Global 🔔\">", "fr": "<label>Titre</label><input id=\"fxmtApTitle\" value=\"FXMT Global 🔔\">", "es": "<label>Título</label><input id=\"fxmtApTitle\" value=\"FXMT Global 🔔\">", "de": "<label>Titel</label><input id=\"fxmtApTitle\" value=\"FXMT Global 🔔\">", "tr": "<label>Başlık</label><input id=\"fxmtApTitle\" value=\"FXMT Global 🔔\">", "pt": "<label>Título</label><input id=\"fxmtApTitle\" value=\"FXMT Global 🔔\">", "ru": "<label>Заголовок</label><input id=\"fxmtApTitle\" value=\"FXMT Global 🔔\">", "zh": "<label>标题</label><input id=\"fxmtApTitle\" value=\"FXMT Global 🔔\">", "ja": "<label>タイトル</label><input id=\"fxmtApTitle\" value=\"FXMT Global 🔔\">", "hi": "<label>शीर्षक</label><input id=\"fxmtApTitle\" value=\"FXMT Global 🔔\">"},
  "<label>نص الإشعار</label><textarea id=\"fxmtApBody\" placeholder=\"اكتب نص الإشعار...\"></textarea>": {"en": "<label>Notification text</label><textarea id=\"fxmtApBody\" placeholder=\"Write the notification text...\"></textarea>", "fr": "<label>Texte de la notification</label><textarea id=\"fxmtApBody\" placeholder=\"Écrivez le texte de la notification...\"></textarea>", "es": "<label>Texto de la notificación</label><textarea id=\"fxmtApBody\" placeholder=\"Escribe el texto de la notificación...\"></textarea>", "de": "<label>Benachrichtigungstext</label><textarea id=\"fxmtApBody\" placeholder=\"Benachrichtigungstext eingeben...\"></textarea>", "tr": "<label>Bildirim metni</label><textarea id=\"fxmtApBody\" placeholder=\"Bildirim metnini yazın...\"></textarea>", "pt": "<label>Texto da notificação</label><textarea id=\"fxmtApBody\" placeholder=\"Escreva o texto da notificação...\"></textarea>", "ru": "<label>Текст уведомления</label><textarea id=\"fxmtApBody\" placeholder=\"Напишите текст уведомления...\"></textarea>", "zh": "<label>通知内容</label><textarea id=\"fxmtApBody\" placeholder=\"输入通知内容...\"></textarea>", "ja": "<label>通知本文</label><textarea id=\"fxmtApBody\" placeholder=\"通知本文を入力...\"></textarea>", "hi": "<label>सूचना का पाठ</label><textarea id=\"fxmtApBody\" placeholder=\"सूचना का पाठ लिखें...\"></textarea>"},
  "<label>الإرسال إلى</label><div class=\"seg\">": {"en": "<label>Send to</label><div class=\"seg\">", "fr": "<label>Envoyer à</label><div class=\"seg\">", "es": "<label>Enviar a</label><div class=\"seg\">", "de": "<label>Senden an</label><div class=\"seg\">", "tr": "<label>Gönderilecek kişi</label><div class=\"seg\">", "pt": "<label>Enviar para</label><div class=\"seg\">", "ru": "<label>Отправить</label><div class=\"seg\">", "zh": "<label>发送至</label><div class=\"seg\">", "ja": "<label>送信先</label><div class=\"seg\">", "hi": "<label>किसे भेजें</label><div class=\"seg\">"},
  "<button type=\"button\" id=\"fxmtApAll\" class=\"on\">الكل</button>": {"en": "<button type=\"button\" id=\"fxmtApAll\" class=\"on\">Everyone</button>", "fr": "<button type=\"button\" id=\"fxmtApAll\" class=\"on\">Tous</button>", "es": "<button type=\"button\" id=\"fxmtApAll\" class=\"on\">Todos</button>", "de": "<button type=\"button\" id=\"fxmtApAll\" class=\"on\">Alle</button>", "tr": "<button type=\"button\" id=\"fxmtApAll\" class=\"on\">Tümü</button>", "pt": "<button type=\"button\" id=\"fxmtApAll\" class=\"on\">Todos</button>", "ru": "<button type=\"button\" id=\"fxmtApAll\" class=\"on\">Всем</button>", "zh": "<button type=\"button\" id=\"fxmtApAll\" class=\"on\">所有人</button>", "ja": "<button type=\"button\" id=\"fxmtApAll\" class=\"on\">全員</button>", "hi": "<button type=\"button\" id=\"fxmtApAll\" class=\"on\">सभी</button>"},
  "<button type=\"button\" id=\"fxmtApSome\">مستخدمين محددين</button></div>": {"en": "<button type=\"button\" id=\"fxmtApSome\">Selected users</button></div>", "fr": "<button type=\"button\" id=\"fxmtApSome\">Utilisateurs spécifiques</button></div>", "es": "<button type=\"button\" id=\"fxmtApSome\">Usuarios específicos</button></div>", "de": "<button type=\"button\" id=\"fxmtApSome\">Ausgewählte Nutzer</button></div>", "tr": "<button type=\"button\" id=\"fxmtApSome\">Belirli kullanıcılar</button></div>", "pt": "<button type=\"button\" id=\"fxmtApSome\">Usuários específicos</button></div>", "ru": "<button type=\"button\" id=\"fxmtApSome\">Выбранным пользователям</button></div>", "zh": "<button type=\"button\" id=\"fxmtApSome\">指定用户</button></div>", "ja": "<button type=\"button\" id=\"fxmtApSome\">特定のユーザー</button></div>", "hi": "<button type=\"button\" id=\"fxmtApSome\">चुने हुए उपयोगकर्ता</button></div>"},
  "<div id=\"fxmtApUsersWrap\" style=\"display:none\"><label>المستخدمون المحددون</label>": {"en": "<div id=\"fxmtApUsersWrap\" style=\"display:none\"><label>Selected users</label>", "fr": "<div id=\"fxmtApUsersWrap\" style=\"display:none\"><label>Utilisateurs spécifiques</label>", "es": "<div id=\"fxmtApUsersWrap\" style=\"display:none\"><label>Usuarios específicos</label>", "de": "<div id=\"fxmtApUsersWrap\" style=\"display:none\"><label>Ausgewählte Nutzer</label>", "tr": "<div id=\"fxmtApUsersWrap\" style=\"display:none\"><label>Belirli kullanıcılar</label>", "pt": "<div id=\"fxmtApUsersWrap\" style=\"display:none\"><label>Usuários específicos</label>", "ru": "<div id=\"fxmtApUsersWrap\" style=\"display:none\"><label>Выбранные пользователи</label>", "zh": "<div id=\"fxmtApUsersWrap\" style=\"display:none\"><label>指定用户</label>", "ja": "<div id=\"fxmtApUsersWrap\" style=\"display:none\"><label>指定ユーザー</label>", "hi": "<div id=\"fxmtApUsersWrap\" style=\"display:none\"><label>चुने हुए उपयोगकर्ता</label>"},
  "<input id=\"fxmtApUsers\" placeholder=\"اكتب اسم المستخدم هنا\">": {"en": "<input id=\"fxmtApUsers\" placeholder=\"Write the username here\">", "fr": "<input id=\"fxmtApUsers\" placeholder=\"Écrivez le nom d'utilisateur ici\">", "es": "<input id=\"fxmtApUsers\" placeholder=\"Escribe el nombre de usuario aquí\">", "de": "<input id=\"fxmtApUsers\" placeholder=\"Benutzernamen hier eingeben\">", "tr": "<input id=\"fxmtApUsers\" placeholder=\"Kullanıcı adını buraya yazın\">", "pt": "<input id=\"fxmtApUsers\" placeholder=\"Escreva o nome de usuário aqui\">", "ru": "<input id=\"fxmtApUsers\" placeholder=\"Напишите имя пользователя здесь\">", "zh": "<input id=\"fxmtApUsers\" placeholder=\"在此输入用户名\">", "ja": "<input id=\"fxmtApUsers\" placeholder=\"ユーザー名をここに入力\">", "hi": "<input id=\"fxmtApUsers\" placeholder=\"यहाँ यूज़रनेम लिखें\">"},
  "<div class=\"hint\">اكتب اسم المستخدم، ولأكثر من واحد افصل بينهم بفاصلة. مثال: ahmad, sara</div></div>": {"en": "<div class=\"hint\">Write the username; for more than one, separate them with a comma. Example: ahmad, sara</div></div>", "fr": "<div class=\"hint\">Écrivez le nom d'utilisateur ; pour plusieurs, séparez-les par une virgule. Exemple : ahmad, sara</div></div>", "es": "<div class=\"hint\">Escribe el nombre de usuario; para más de uno, sepáralos con una coma. Ejemplo: ahmad, sara</div></div>", "de": "<div class=\"hint\">Geben Sie den Benutzernamen ein; trennen Sie mehrere durch Kommas. Beispiel: ahmad, sara</div></div>", "tr": "<div class=\"hint\">Kullanıcı adını yazın, birden fazla için virgülle ayırın. Örnek: ahmad, sara</div></div>", "pt": "<div class=\"hint\">Escreva o nome de usuário e, para mais de um, separe-os por vírgula. Exemplo: ahmad, sara</div></div>", "ru": "<div class=\"hint\">Напишите имя пользователя, а если их несколько — разделите запятыми. Пример: ahmad, sara</div></div>", "zh": "<div class=\"hint\">输入用户名；如有多个，请用逗号分隔。例如：ahmad, sara</div></div>", "ja": "<div class=\"hint\">ユーザー名を入力してください。複数人の場合はカンマで区切ってください。例：ahmad, sara</div></div>", "hi": "<div class=\"hint\">यूज़रनेम लिखें, और एक से अधिक के लिए उन्हें अल्पविराम से अलग करें। उदाहरण: ahmad, sara</div></div>"},
  "<label>كلمة سر الإدارة</label><input id=\"fxmtApSecret\" type=\"password\" placeholder=\"PUSH_ADMIN_SECRET\">": {"en": "<label>Admin password</label><input id=\"fxmtApSecret\" type=\"password\" placeholder=\"PUSH_ADMIN_SECRET\">", "fr": "<label>Mot de passe administrateur</label><input id=\"fxmtApSecret\" type=\"password\" placeholder=\"PUSH_ADMIN_SECRET\">", "es": "<label>Contraseña de administración</label><input id=\"fxmtApSecret\" type=\"password\" placeholder=\"PUSH_ADMIN_SECRET\">", "de": "<label>Admin-Passwort</label><input id=\"fxmtApSecret\" type=\"password\" placeholder=\"PUSH_ADMIN_SECRET\">", "tr": "<label>Yönetim şifresi</label><input id=\"fxmtApSecret\" type=\"password\" placeholder=\"PUSH_ADMIN_SECRET\">", "pt": "<label>Senha de administração</label><input id=\"fxmtApSecret\" type=\"password\" placeholder=\"PUSH_ADMIN_SECRET\">", "ru": "<label>Пароль администратора</label><input id=\"fxmtApSecret\" type=\"password\" placeholder=\"PUSH_ADMIN_SECRET\">", "zh": "<label>管理员密码</label><input id=\"fxmtApSecret\" type=\"password\" placeholder=\"PUSH_ADMIN_SECRET\">", "ja": "<label>管理者パスワード</label><input id=\"fxmtApSecret\" type=\"password\" placeholder=\"PUSH_ADMIN_SECRET\">", "hi": "<label>प्रशासन पासवर्ड</label><input id=\"fxmtApSecret\" type=\"password\" placeholder=\"PUSH_ADMIN_SECRET\">"},
  "<button type=\"button\" class=\"send\" id=\"fxmtApSend\">إرسال الآن</button>": {"en": "<button type=\"button\" class=\"send\" id=\"fxmtApSend\">Send now</button>", "fr": "<button type=\"button\" class=\"send\" id=\"fxmtApSend\">Envoyer maintenant</button>", "es": "<button type=\"button\" class=\"send\" id=\"fxmtApSend\">Enviar ahora</button>", "de": "<button type=\"button\" class=\"send\" id=\"fxmtApSend\">Jetzt senden</button>", "tr": "<button type=\"button\" class=\"send\" id=\"fxmtApSend\">Şimdi gönder</button>", "pt": "<button type=\"button\" class=\"send\" id=\"fxmtApSend\">Enviar agora</button>", "ru": "<button type=\"button\" class=\"send\" id=\"fxmtApSend\">Отправить сейчас</button>", "zh": "<button type=\"button\" class=\"send\" id=\"fxmtApSend\">立即发送</button>", "ja": "<button type=\"button\" class=\"send\" id=\"fxmtApSend\">今すぐ送信</button>", "hi": "<button type=\"button\" class=\"send\" id=\"fxmtApSend\">अभी भेजें</button>"},
  "<button type=\"button\" class=\"cancel\" id=\"fxmtApCancel\">إلغاء</button></div>": {"en": "<button type=\"button\" class=\"cancel\" id=\"fxmtApCancel\">Cancel</button></div>", "fr": "<button type=\"button\" class=\"cancel\" id=\"fxmtApCancel\">Annuler</button></div>", "es": "<button type=\"button\" class=\"cancel\" id=\"fxmtApCancel\">Cancelar</button></div>", "de": "<button type=\"button\" class=\"cancel\" id=\"fxmtApCancel\">Abbrechen</button></div>", "tr": "<button type=\"button\" class=\"cancel\" id=\"fxmtApCancel\">İptal</button></div>", "pt": "<button type=\"button\" class=\"cancel\" id=\"fxmtApCancel\">Cancelar</button></div>", "ru": "<button type=\"button\" class=\"cancel\" id=\"fxmtApCancel\">Отмена</button></div>", "zh": "<button type=\"button\" class=\"cancel\" id=\"fxmtApCancel\">取消</button></div>", "ja": "<button type=\"button\" class=\"cancel\" id=\"fxmtApCancel\">キャンセル</button></div>", "hi": "<button type=\"button\" class=\"cancel\" id=\"fxmtApCancel\">रद्द करें</button></div>"},
  "اكتب نص الإشعار أولاً": {"en": "Write the notification text first", "fr": "Écrivez d'abord le texte de la notification", "es": "Escribe primero el texto de la notificación", "de": "Geben Sie zuerst den Benachrichtigungstext ein", "tr": "Önce bildirim metnini yazın", "pt": "Escreva primeiro o texto da notificação", "ru": "Сначала напишите текст уведомления", "zh": "请先输入通知内容", "ja": "まず通知本文を入力してください", "hi": "पहले सूचना का पाठ लिखें"},
  "أدخل كلمة سر الإدارة": {"en": "Enter the admin password", "fr": "Saisissez le mot de passe administrateur", "es": "Introduce la contraseña de administración", "de": "Geben Sie das Admin-Passwort ein", "tr": "Yönetim şifresini girin", "pt": "Insira a senha de administração", "ru": "Введите пароль администратора", "zh": "请输入管理员密码", "ja": "管理者パスワードを入力してください", "hi": "प्रशासन पासवर्ड दर्ज करें"},
  "اكتب أسماء المستخدمين": {"en": "Write the usernames", "fr": "Écrivez les noms d'utilisateur", "es": "Escribe los nombres de usuario", "de": "Geben Sie die Benutzernamen ein", "tr": "Kullanıcı adlarını yazın", "pt": "Escreva os nomes de usuário", "ru": "Напишите имена пользователей", "zh": "请输入用户名", "ja": "ユーザー名を入力してください", "hi": "यूज़रनेम लिखें"},
  "جارٍ الإرسال، قد يستغرق حتى دقيقة...": {"en": "Sending, may take up to a minute...", "fr": "Envoi en cours, cela peut prendre jusqu'à une minute...", "es": "Enviando; puede tardar hasta un minuto...", "de": "Wird gesendet, kann bis zu einer Minute dauern...", "tr": "Gönderiliyor, bir dakikaya kadar sürebilir...", "pt": "Enviando, pode levar até um minuto...", "ru": "Отправка, это может занять до минуты...", "zh": "正在发送，可能需要长达一分钟...", "ja": "送信中です。最大1分ほどかかる場合があります...", "hi": "भेजा जा रहा है, इसमें एक मिनट तक लग सकता है..."},
  "تم إرسال الإشعار إلى ": {"en": "Notification sent to ", "fr": "Notification envoyée à ", "es": "Notificación enviada a ", "de": "Benachrichtigung gesendet an ", "tr": "Bildirim gönderildi: ", "pt": "Notificação enviada para ", "ru": "Уведомление отправлено на ", "zh": "通知已发送至 ", "ja": "通知を ", "hi": "सूचना भेज दी गई "},
  " جهاز ✅": {"en": " device(s) ✅", "fr": " appareil(s) ✅", "es": " dispositivo(s) ✅", "de": " Gerät ✅", "tr": " cihaz ✅", "pt": " dispositivo(s) ✅", "ru": " устр. ✅", "zh": " 台设备 ✅", "ja": " 台の端末に送信しました ✅", "hi": " डिवाइस ✅"},
  "كلمة سر الإدارة غير صحيحة": {"en": "Incorrect admin password", "fr": "Mot de passe administrateur incorrect", "es": "La contraseña de administración es incorrecta", "de": "Admin-Passwort ist falsch", "tr": "Yönetim şifresi yanlış", "pt": "Senha de administração incorreta", "ru": "Неверный пароль администратора", "zh": "管理员密码不正确", "ja": "管理者パスワードが正しくありません", "hi": "प्रशासन पासवर्ड गलत है"},
  "إرسال الآن": {"en": "Send now", "fr": "Envoyer maintenant", "es": "Enviar ahora", "de": "Jetzt senden", "tr": "Şimdi gönder", "pt": "Enviar agora", "ru": "Отправить сейчас", "zh": "立即发送", "ja": "今すぐ送信", "hi": "अभी भेजें"},
  "فشل الإرسال، حاول مرة أخرى": {"en": "Sending failed, try again", "fr": "Échec de l'envoi, réessayez", "es": "Error al enviar; inténtalo de nuevo", "de": "Senden fehlgeschlagen, versuchen Sie es erneut", "tr": "Gönderim başarısız, tekrar deneyin", "pt": "Falha no envio, tente novamente", "ru": "Не удалось отправить, попробуйте ещё раз", "zh": "发送失败，请重试", "ja": "送信に失敗しました。もう一度お試しください", "hi": "भेजना विफल हुआ, फिर कोशिश करें"},
  "تعذر الاتصال بالخادم، تحقق من الإنترنت وحاول مرة أخرى": {"en": "Could not connect to the server. Check your internet and try again", "fr": "Impossible de se connecter au serveur ; vérifiez Internet et réessayez", "es": "No se pudo conectar con el servidor. Comprueba tu conexión a internet e inténtalo de nuevo", "de": "Verbindung zum Server nicht möglich. Prüfen Sie das Internet und versuchen Sie es erneut", "tr": "Sunucuya bağlanılamadı, interneti kontrol edip tekrar deneyin", "pt": "Não foi possível conectar ao servidor. Verifique a internet e tente novamente", "ru": "Не удалось подключиться к серверу. Проверьте интернет и попробуйте ещё раз", "zh": "无法连接服务器，请检查网络后重试", "ja": "サーバーに接続できませんでした。インターネット接続を確認して、もう一度お試しください", "hi": "सर्वर से कनेक्ट नहीं हो सका, इंटरनेट जाँचकर फिर कोशिश करें"},
  "<span class=\"account-menu-copy\"><strong>إرسال إشعار</strong>": {"en": "<span class=\"account-menu-copy\"><strong>Send notification</strong>", "fr": "<span class=\"account-menu-copy\"><strong>Envoyer une notification</strong>", "es": "<span class=\"account-menu-copy\"><strong>Enviar notificación</strong>", "de": "<span class=\"account-menu-copy\"><strong>Benachrichtigung senden</strong>", "tr": "<span class=\"account-menu-copy\"><strong>Bildirim gönder</strong>", "pt": "<span class=\"account-menu-copy\"><strong>Enviar notificação</strong>", "ru": "<span class=\"account-menu-copy\"><strong>Отправить уведомление</strong>", "zh": "<span class=\"account-menu-copy\"><strong>发送通知</strong>", "ja": "<span class=\"account-menu-copy\"><strong>通知を送信</strong>", "hi": "<span class=\"account-menu-copy\"><strong>सूचना भेजें</strong>"},
  "<small>للمستخدمين المحددين أو للكل</small></span>": {"en": "<small>To selected users or everyone</small></span>", "fr": "<small>Aux utilisateurs spécifiques ou à tous</small></span>", "es": "<small>A usuarios específicos o a todos</small></span>", "de": "<small>An ausgewählte Nutzer oder an alle</small></span>", "tr": "<small>Belirli kullanıcılara veya herkese</small></span>", "pt": "<small>Para usuários específicos ou para todos</small></span>", "ru": "<small>Выбранным пользователям или всем</small></span>", "zh": "<small>发送给指定用户或所有人</small></span>", "ja": "<small>特定のユーザーまたは全員へ</small></span>", "hi": "<small>चुने हुए उपयोगकर्ताओं या सभी को</small></span>"},
  "٩+": {"en": "٩+", "fr": "٩+", "es": "٩+", "de": "٩+", "tr": "٩+", "pt": "٩+", "ru": "٩+", "zh": "٩+", "ja": "٩+", "hi": "٩+"},
  "٠١٢٣٤٥٦٧٨٩": {"en": "٠١٢٣٤٥٦٧٨٩", "fr": "٠١٢٣٤٥٦٧٨٩", "es": "٠١٢٣٤٥٦٧٨٩", "de": "٠١٢٣٤٥٦٧٨٩", "tr": "٠١٢٣٤٥٦٧٨٩", "pt": "٠١٢٣٤٥٦٧٨٩", "ru": "٠١٢٣٤٥٦٧٨٩", "zh": "٠١٢٣٤٥٦٧٨٩", "ja": "٠١٢٣٤٥٦٧٨٩", "hi": "٠١٢٣٤٥٦٧٨٩"},
  "إيداع": {"en": "Deposit", "fr": "Dépôt", "es": "Depósito", "de": "Einzahlung", "tr": "Yatırma", "pt": "Depósito", "ru": "Пополнение", "zh": "充值", "ja": "入金", "hi": "जमा"},
  "سحب": {"en": "Withdrawal", "fr": "Retrait", "es": "Retiro", "de": "Auszahlung", "tr": "Çekme", "pt": "Saque", "ru": "Вывод", "zh": "提现", "ja": "出金", "hi": "निकासी"},
  "تحويل داخلي": {"en": "Internal transfer", "fr": "Transfert interne", "es": "Transferencia interna", "de": "Interne Überweisung", "tr": "Dahili transfer", "pt": "Transferência interna", "ru": "Внутренний перевод", "zh": "内部转账", "ja": "内部送金", "hi": "आंतरिक ट्रांसफ़र"},
  "معاملة": {"en": "Transaction", "fr": "Transaction", "es": "Transacción", "de": "Transaktion", "tr": "İşlem", "pt": "Transação", "ru": "Операция", "zh": "交易", "ja": "取引", "hi": "लेन-देन"},
  "توثيق": {"en": "Verification", "fr": "Vérification", "es": "Verificación", "de": "Verifizierung", "tr": "Doğrulama", "pt": "Verificação", "ru": "Подтверждение", "zh": "验证", "ja": "認証", "hi": "सत्यापन"},
  "تسجيل دخول": {"en": "Sign-in", "fr": "Connexion", "es": "Inicio de sesión", "de": "Anmeldung", "tr": "Giriş", "pt": "Login", "ru": "Вход", "zh": "登录", "ja": "ログイン", "hi": "साइन-इन"},
  "أمان": {"en": "Security", "fr": "Sécurité", "es": "Seguridad", "de": "Sicherheit", "tr": "Güvenlik", "pt": "Segurança", "ru": "Безопасность", "zh": "安全", "ja": "セキュリティ", "hi": "सुरक्षा"},
  "جلسة تزامن": {"en": "Sync session", "fr": "Session de synchronisation", "es": "Sesión de sincronización", "de": "Synchronisierungssitzung", "tr": "Senkronizasyon oturumu", "pt": "Sessão de sincronização", "ru": "Сеанс синхронизации", "zh": "同步会话", "ja": "同期セッション", "hi": "सिंक सत्र"},
  "تنبيه سعر": {"en": "Price alert", "fr": "Alerte de prix", "es": "Alerta de precio", "de": "Preisalarm", "tr": "Fiyat uyarısı", "pt": "Alerta de preço", "ru": "Оповещение о цене", "zh": "价格提醒", "ja": "価格アラート", "hi": "मूल्य अलर्ट"},
  "إشعار عام": {"en": "General notification", "fr": "Notification générale", "es": "Notificación general", "de": "Allgemeine Benachrichtigung", "tr": "Genel bildirim", "pt": "Notificação geral", "ru": "Общее уведомление", "zh": "一般通知", "ja": "一般通知", "hi": "सामान्य सूचना"},
  "الرئيسية": {"en": "Home", "fr": "Accueil", "es": "Inicio", "de": "Startseite", "tr": "Ana sayfa", "pt": "Início", "ru": "Главная", "zh": "首页", "ja": "ホーム", "hi": "होम"},
  "الأسواق": {"en": "Markets", "fr": "Marchés", "es": "Mercados", "de": "Märkte", "tr": "Piyasalar", "pt": "Mercados", "ru": "Рынки", "zh": "市场", "ja": "マーケット", "hi": "बाज़ार"},
  "الأصول": {"en": "Assets", "fr": "Actifs", "es": "Activos", "de": "Vermögenswerte", "tr": "Varlıklar", "pt": "Ativos", "ru": "Активы", "zh": "资产", "ja": "資産", "hi": "संपत्ति"},
  "التزامن": {"en": "Sync", "fr": "Synchronisation", "es": "Sincronización", "de": "Synchronisierung", "tr": "Senkronizasyon", "pt": "Sincronização", "ru": "Синхронизация", "zh": "同步", "ja": "同期", "hi": "सिंक"},
  "الحساب": {"en": "Account", "fr": "Compte", "es": "Cuenta", "de": "Konto", "tr": "Hesap", "pt": "Conta", "ru": "Аккаунт", "zh": "账户", "ja": "アカウント", "hi": "खाता"},
  "فتح قسم ": {"en": "Open section ", "fr": "Ouvrir la section ", "es": "Abrir sección ", "de": "Bereich öffnen ", "tr": "Bölümü aç ", "pt": "Abrir seção ", "ru": "Открыть раздел ", "zh": "打开部分 ", "ja": "セクションを開く ", "hi": "अनुभाग खोलें "},
  "الكل": {"en": "All", "fr": "Tous", "es": "Todo", "de": "Alle", "tr": "Tümü", "pt": "Todos", "ru": "Все", "zh": "全部", "ja": "すべて", "hi": "सभी"},
  "غير المقروء": {"en": "Unread", "fr": "Non lues", "es": "Sin leer", "de": "Ungelesen", "tr": "Okunmamış", "pt": "Não lidas", "ru": "Непрочитанные", "zh": "未读", "ja": "未読", "hi": "अपठित"},
  "معاملات": {"en": "Transactions", "fr": "Transactions", "es": "Transacciones", "de": "Transaktionen", "tr": "İşlemler", "pt": "Transações", "ru": "Операции", "zh": "交易", "ja": "取引", "hi": "लेन-देन"},
  "أسعار": {"en": "Prices", "fr": "Prix", "es": "Precios", "de": "Preise", "tr": "Fiyatlar", "pt": "Preços", "ru": "Цены", "zh": "价格", "ja": "価格", "hi": "मूल्य"},
  "جلسات": {"en": "Sessions", "fr": "Sessions", "es": "Sesiones", "de": "Sitzungen", "tr": "Oturumlar", "pt": "Sessões", "ru": "Сеансы", "zh": "会话", "ja": "セッション", "hi": "सत्र"},
  "عام": {"en": "General", "fr": "Général", "es": "General", "de": "Allgemein", "tr": "Genel", "pt": "Geral", "ru": "Общие", "zh": "一般", "ja": "一般", "hi": "सामान्य"},
  "<button class=\"x\" data-act=\"close\" aria-label=\"رجوع\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M9.5 4.5 16.5 12l-7 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><h2>مركز الإشعارات</h2>": {"en": "<button class=\"x\" data-act=\"close\" aria-label=\"Back\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M9.5 4.5 16.5 12l-7 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><h2>Notification center</h2>", "fr": "<button class=\"x\" data-act=\"close\" aria-label=\"Retour\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M9.5 4.5 16.5 12l-7 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><h2>Centre de notifications</h2>", "es": "<button class=\"x\" data-act=\"close\" aria-label=\"Atrás\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M9.5 4.5 16.5 12l-7 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><h2>Centro de notificaciones</h2>", "de": "<button class=\"x\" data-act=\"close\" aria-label=\"Zurück\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M9.5 4.5 16.5 12l-7 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><h2>Benachrichtigungscenter</h2>", "tr": "<button class=\"x\" data-act=\"close\" aria-label=\"Geri\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M9.5 4.5 16.5 12l-7 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><h2>Bildirim merkezi</h2>", "pt": "<button class=\"x\" data-act=\"close\" aria-label=\"Voltar\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M9.5 4.5 16.5 12l-7 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><h2>Central de notificações</h2>", "ru": "<button class=\"x\" data-act=\"close\" aria-label=\"Назад\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M9.5 4.5 16.5 12l-7 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><h2>Центр уведомлений</h2>", "zh": "<button class=\"x\" data-act=\"close\" aria-label=\"返回\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M9.5 4.5 16.5 12l-7 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><h2>通知中心</h2>", "ja": "<button class=\"x\" data-act=\"close\" aria-label=\"戻る\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M9.5 4.5 16.5 12l-7 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><h2>通知センター</h2>", "hi": "<button class=\"x\" data-act=\"close\" aria-label=\"वापस\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\"><path d=\"M9.5 4.5 16.5 12l-7 7.5\" stroke=\"currentColor\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button><h2>सूचना केंद्र</h2>"},
  "<button class=\"readall\" data-act=\"readall\">قراءة الكل</button>": {"en": "<button class=\"readall\" data-act=\"readall\">Mark all read</button>", "fr": "<button class=\"readall\" data-act=\"readall\">Tout marquer comme lu</button>", "es": "<button class=\"readall\" data-act=\"readall\">Marcar todo como leído</button>", "de": "<button class=\"readall\" data-act=\"readall\">Alle lesen</button>", "tr": "<button class=\"readall\" data-act=\"readall\">Tümünü oku</button>", "pt": "<button class=\"readall\" data-act=\"readall\">Marcar tudo como lido</button>", "ru": "<button class=\"readall\" data-act=\"readall\">Отметить все как прочитанные</button>", "zh": "<button class=\"readall\" data-act=\"readall\">全部标为已读</button>", "ja": "<button class=\"readall\" data-act=\"readall\">すべて既読にする</button>", "hi": "<button class=\"readall\" data-act=\"readall\">सभी पढ़ें</button>"},
  "<div class=\"empty\">لا توجد إشعارات هنا بعد</div>": {"en": "<div class=\"empty\">No notifications here yet</div>", "fr": "<div class=\"empty\">Aucune notification ici pour le moment</div>", "es": "<div class=\"empty\">Aún no hay notificaciones aquí</div>", "de": "<div class=\"empty\">Hier sind noch keine Benachrichtigungen</div>", "tr": "<div class=\"empty\">Burada henüz bildirim yok</div>", "pt": "<div class=\"empty\">Ainda não há notificações aqui</div>", "ru": "<div class=\"empty\">Здесь пока нет уведомлений</div>", "zh": "<div class=\"empty\">此处暂无通知</div>", "ja": "<div class=\"empty\">ここにはまだ通知がありません</div>", "hi": "<div class=\"empty\">यहाँ अभी कोई सूचना नहीं है</div>"},
  "<span class=\"account-menu-copy\"><strong>مركز الإشعارات</strong>": {"en": "<span class=\"account-menu-copy\"><strong>Notification center</strong>", "fr": "<span class=\"account-menu-copy\"><strong>Centre de notifications</strong>", "es": "<span class=\"account-menu-copy\"><strong>Centro de notificaciones</strong>", "de": "<span class=\"account-menu-copy\"><strong>Benachrichtigungscenter</strong>", "tr": "<span class=\"account-menu-copy\"><strong>Bildirim merkezi</strong>", "pt": "<span class=\"account-menu-copy\"><strong>Central de notificações</strong>", "ru": "<span class=\"account-menu-copy\"><strong>Центр уведомлений</strong>", "zh": "<span class=\"account-menu-copy\"><strong>通知中心</strong>", "ja": "<span class=\"account-menu-copy\"><strong>通知センター</strong>", "hi": "<span class=\"account-menu-copy\"><strong>सूचना केंद्र</strong>"},
  "<small>كل إشعاراتك وتفاصيلها</small></span>": {"en": "<small>All your notifications and their details</small></span>", "fr": "<small>Toutes vos notifications et leurs détails</small></span>", "es": "<small>Todas tus notificaciones y sus detalles</small></span>", "de": "<small>Alle Ihre Benachrichtigungen und Details</small></span>", "tr": "<small>Tüm bildirimleriniz ve ayrıntıları</small></span>", "pt": "<small>Todas as suas notificações e detalhes</small></span>", "ru": "<small>Все ваши уведомления и их подробности</small></span>", "zh": "<small>您的所有通知及其详情</small></span>", "ja": "<small>すべての通知とその詳細</small></span>", "hi": "<small>आपकी सभी सूचनाएँ और उनका विवरण</small></span>"},
  "تعذر إرفاق الصورة، جرّب الاختيار من المعرض": {"en": "Could not attach the photo. Try choosing from the gallery", "fr": "Impossible de joindre la photo ; essayez de la choisir dans la galerie", "es": "No se pudo adjuntar la imagen; prueba a elegirla de la galería", "de": "Bild konnte nicht angehängt werden. Versuchen Sie die Auswahl aus der Galerie", "tr": "Görüntü eklenemedi, galeriden seçmeyi deneyin", "pt": "Não foi possível anexar a imagem. Tente escolher da galeria", "ru": "Не удалось прикрепить изображение, попробуйте выбрать из галереи", "zh": "无法附加图片，请尝试从相册中选择", "ja": "画像を添付できませんでした。ギャラリーから選択してお試しください", "hi": "छवि संलग्न नहीं हो सकी, गैलरी से चुनने की कोशिश करें"},
  "تعذر التقاط الصورة، حاول مرة أخرى": {"en": "Could not take the photo. Try again", "fr": "Impossible de prendre la photo, réessayez", "es": "No se pudo tomar la foto; inténtalo de nuevo", "de": "Foto konnte nicht aufgenommen werden. Versuchen Sie es erneut", "tr": "Fotoğraf çekilemedi, tekrar deneyin", "pt": "Não foi possível capturar a imagem. Tente novamente", "ru": "Не удалось сделать снимок, попробуйте ещё раз", "zh": "无法拍摄照片，请重试", "ja": "写真を撮影できませんでした。もう一度お試しください", "hi": "फ़ोटो नहीं लिया जा सका, फिर कोशिश करें"},
  "تم إلغاء التقاط الصورة": {"en": "Photo capture cancelled", "fr": "Prise de photo annulée", "es": "Captura de foto cancelada", "de": "Fotoaufnahme abgebrochen", "tr": "Fotoğraf çekimi iptal edildi", "pt": "Captura da imagem cancelada", "ru": "Съёмка отменена", "zh": "拍照已取消", "ja": "写真の撮影をキャンセルしました", "hi": "फ़ोटो लेना रद्द कर दिया गया"},
  "لم يتم منح إذن الكاميرا، فعّله من إعدادات التطبيق": {"en": "Camera permission was not granted. Enable it in app settings", "fr": "L'autorisation d'accès à la caméra n'a pas été accordée ; activez-la dans les paramètres de l'application", "es": "No se concedió permiso de cámara; actívalo en los ajustes de la app", "de": "Kameraberechtigung nicht erteilt. Aktivieren Sie sie in den App-Einstellungen", "tr": "Kamera izni verilmedi, uygulama ayarlarından etkinleştirin", "pt": "A permissão da câmera não foi concedida. Ative-a nas configurações do aplicativo", "ru": "Разрешение на камеру не предоставлено, включите его в настройках приложения", "zh": "未授予相机权限，请在应用设置中开启", "ja": "カメラの許可が付与されていません。アプリの設定で有効にしてください", "hi": "कैमरे की अनुमति नहीं मिली, ऐप सेटिंग से चालू करें"},
  "تعذر فتح الكاميرا، جرّب الاختيار من المعرض": {"en": "Could not open the camera. Try choosing from the gallery", "fr": "Impossible d'ouvrir la caméra ; essayez de choisir dans la galerie", "es": "No se pudo abrir la cámara; prueba a elegir de la galería", "de": "Kamera konnte nicht geöffnet werden. Versuchen Sie die Auswahl aus der Galerie", "tr": "Kamera açılamadı, galeriden seçmeyi deneyin", "pt": "Não foi possível abrir a câmera. Tente escolher da galeria", "ru": "Не удалось открыть камеру, попробуйте выбрать из галереи", "zh": "无法打开相机，请尝试从相册中选择", "ja": "カメラを開けませんでした。ギャラリーから選択してお試しください", "hi": "कैमरा नहीं खुल सका, गैलरी से चुनने की कोशिश करें"},
  "<h2>إرفاق صورة الهوية</h2>": {"en": "<h2>Attach identity photo</h2>", "fr": "<h2>Joindre une photo d'identité</h2>", "es": "<h2>Adjuntar foto de identidad</h2>", "de": "<h2>Ausweisbild anhängen</h2>", "tr": "<h2>Kimlik fotoğrafı ekle</h2>", "pt": "<h2>Anexar foto de identidade</h2>", "ru": "<h2>Прикрепить фото документа</h2>", "zh": "<h2>附加身份图片</h2>", "ja": "<h2>本人確認書類の写真を添付</h2>", "hi": "<h2>पहचान की फ़ोटो संलग्न करें</h2>"},
  "<p class=\"sub\">اختر طريقة إضافة الصورة</p>": {"en": "<p class=\"sub\">Choose how to add the photo</p>", "fr": "<p class=\"sub\">Choisissez comment ajouter la photo</p>", "es": "<p class=\"sub\">Elige cómo añadir la foto</p>", "de": "<p class=\"sub\">Wählen Sie, wie das Bild hinzugefügt werden soll</p>", "tr": "<p class=\"sub\">Görüntüyü ekleme yöntemini seçin</p>", "pt": "<p class=\"sub\">Escolha como adicionar a foto</p>", "ru": "<p class=\"sub\">Выберите способ добавления изображения</p>", "zh": "<p class=\"sub\">选择添加图片的方式</p>", "ja": "<p class=\"sub\">写真の追加方法を選択してください</p>", "hi": "<p class=\"sub\">छवि जोड़ने का तरीका चुनें</p>"},
  "<button type=\"button\" class=\"cam\">📷 التقاط صورة</button>": {"en": "<button type=\"button\" class=\"cam\">📷 Take photo</button>", "fr": "<button type=\"button\" class=\"cam\">📷 Prendre une photo</button>", "es": "<button type=\"button\" class=\"cam\">📷 Tomar foto</button>", "de": "<button type=\"button\" class=\"cam\">📷 Foto aufnehmen</button>", "tr": "<button type=\"button\" class=\"cam\">📷 Fotoğraf çek</button>", "pt": "<button type=\"button\" class=\"cam\">📷 Tirar foto</button>", "ru": "<button type=\"button\" class=\"cam\">📷 Сделать снимок</button>", "zh": "<button type=\"button\" class=\"cam\">📷 拍照</button>", "ja": "<button type=\"button\" class=\"cam\">📷 写真を撮影</button>", "hi": "<button type=\"button\" class=\"cam\">📷 फ़ोटो लें</button>"},
  "<button type=\"button\" class=\"gal\">🖼️ اختيار من المعرض</button>": {"en": "<button type=\"button\" class=\"gal\">🖼️ Choose from gallery</button>", "fr": "<button type=\"button\" class=\"gal\">🖼️ Choisir dans la galerie</button>", "es": "<button type=\"button\" class=\"gal\">🖼️ Elegir de la galería</button>", "de": "<button type=\"button\" class=\"gal\">🖼️ Aus Galerie auswählen</button>", "tr": "<button type=\"button\" class=\"gal\">🖼️ Galeriden seç</button>", "pt": "<button type=\"button\" class=\"gal\">🖼️ Escolher da galeria</button>", "ru": "<button type=\"button\" class=\"gal\">🖼️ Выбрать из галереи</button>", "zh": "<button type=\"button\" class=\"gal\">🖼️ 从相册选择</button>", "ja": "<button type=\"button\" class=\"gal\">🖼️ ギャラリーから選択</button>", "hi": "<button type=\"button\" class=\"gal\">🖼️ गैलरी से चुनें</button>"},
  "<button type=\"button\" class=\"cancel\">إلغاء</button>": {"en": "<button type=\"button\" class=\"cancel\">Cancel</button>", "fr": "<button type=\"button\" class=\"cancel\">Annuler</button>", "es": "<button type=\"button\" class=\"cancel\">Cancelar</button>", "de": "<button type=\"button\" class=\"cancel\">Abbrechen</button>", "tr": "<button type=\"button\" class=\"cancel\">İptal</button>", "pt": "<button type=\"button\" class=\"cancel\">Cancelar</button>", "ru": "<button type=\"button\" class=\"cancel\">Отмена</button>", "zh": "<button type=\"button\" class=\"cancel\">取消</button>", "ja": "<button type=\"button\" class=\"cancel\">キャンセル</button>", "hi": "<button type=\"button\" class=\"cancel\">रद्द करें</button>"},
};
const fxmtLangGuard = String.raw`<script id="fxmt-lang-guard">(function () {
  try {
    var SUPPORTED = ['ar', 'en', 'fr', 'es', 'de', 'tr', 'pt', 'ru', 'zh', 'ja', 'hi'];
    function norm(v) {
      v = String(v || '').toLowerCase().split(/[-_]/)[0];
      return SUPPORTED.indexOf(v) > -1 ? v : '';
    }
    function choice() {
      try { return norm(localStorage.getItem('fxmt-lang-choice')); } catch (e) { return ''; }
    }
    // The backup (fxmt-lang-choice) is written ONLY here, on an explicit
    // user pick. It is never learned from document lang, the wallet key,
    // or a cloud-synced value: account sync can overwrite
    // fxmt-wallet-language with another device's language (e.g. Turkish),
    // and the old 1.5s interval then saved that synced language into the
    // backup, destroying the user's real choice (English -> Turkish).
    function saveExplicit(v) {
      v = norm(v);
      if (!v) return;
      try {
        localStorage.setItem('fxmt-lang-choice', v);
        localStorage.setItem('fxmt-wallet-language', v);
      } catch (e) {}
    }
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest &&
        e.target.closest('[data-account-language-option],[data-language-option]');
      if (!el) return;
      saveExplicit(el.getAttribute('data-account-language-option') ||
                   el.getAttribute('data-language-option'));
    }, true);
    document.addEventListener('change', function (e) {
      var el = e.target;
      if (el && (el.id === 'languageSelect' || el.id === 'accountLanguageSelect')) {
        saveExplicit(el.value);
      }
    }, true);
    // Restore the saved choice over whatever sync/boot left behind.
    var b = choice();
    if (b) {
      try {
        if (norm(localStorage.getItem('fxmt-wallet-language')) !== b) {
          localStorage.setItem('fxmt-wallet-language', b);
        }
      } catch (e) {}
      var cur = norm(document.documentElement.lang);
      if (cur && cur !== b) {
        // Boot already rendered in the wrong language; reload once so the
        // platform boots from the restored wallet key. The flag is keyed
        // by (choice, wrong-lang) so a later different flip can still heal
        // without ever looping on the same one.
        var flag = 'fxmt-lang-fixed:' + b + ':' + cur;
        var done = false;
        try { done = !!sessionStorage.getItem(flag); } catch (e) {}
        if (!done) {
          try { sessionStorage.setItem(flag, '1'); } catch (e) {}
          location.reload();
          return;
        }
      }
      // If account sync overwrites the wallet key later in this session,
      // re-assert the saved choice so the NEXT boot is correct. This only
      // ever writes fxmt-wallet-language from the backup; it never writes
      // the backup itself, and an explicit pick updates the backup first
      // (capture phase above), so this cannot fight the user.
      setInterval(function () {
        try {
          var c = choice();
          if (c && norm(localStorage.getItem('fxmt-wallet-language')) !== c) {
            localStorage.setItem('fxmt-wallet-language', c);
          }
        } catch (e) {}
      }, 1500);
    }
  } catch (e) {}
})();</script>`;
const fxmtI18n =
  '<script id="fxmt-i18n">(function () { var S = ' +
  JSON.stringify(fxmtAppStrings) +
  ';' +
  String.raw`
  var LANGS = ['en', 'fr', 'es', 'de', 'tr', 'pt', 'ru', 'zh', 'ja', 'hi'];
  var SUPPORTED = ['ar'].concat(LANGS);
  var D = {};       // Arabic text segment -> { lang: translation }
  var ALT_ALL = {}; // «الكل» inside #fxmtApAll = "Everyone", not filter "All"
  function hasAr(s) { return /[\u0600-\u06FF]/.test(s); }
  // Extract the translatable segments of one string literal in document
  // order: text nodes plus placeholder / aria-label / title attribute
  // values. HTML literals (44 of the 118, e.g. the مركز الإشعارات and
  // إرسال إشعار rows) therefore contribute their inner text instead of
  // being missed whole, which is why they stayed Arabic in English mode.
  function segs(str) {
    var t = document.createElement('template');
    t.innerHTML = str;
    var out = [];
    (function walk(node) {
      for (var i = 0; i < node.childNodes.length; i++) {
        var n = node.childNodes[i];
        if (n.nodeType === 3) {
          if (n.nodeValue.trim()) out.push(n.nodeValue);
        } else if (n.nodeType === 1) {
          if (n.attributes) {
            for (var j = 0; j < n.attributes.length; j++) {
              var a = n.attributes[j];
              if (a.name === 'placeholder' || a.name === 'aria-label' || a.name === 'title') {
                out.push(a.value);
              }
            }
          }
          walk(n);
        }
      }
    })(t.content);
    return out;
  }
  function addSeg(a, t, L, alt) {
    var k = a.trim(), v = t.trim();
    if (!k || !v || !hasAr(k)) return;
    if (alt) { ALT_ALL[L] = v; return; }
    if (!D[k]) D[k] = {};
    D[k][L] = v; // last wins: plain «الكل» (filter "All") over the admin row
  }
  Object.keys(S).forEach(function (ar) {
    var entry = S[ar];
    var alt = ar.indexOf('id="fxmtApAll"') > -1;
    if (ar.charAt(0) === '[') {
      // Selector literal, not UI text: only its aria-label values
      // («إغلاق») are translatable segments.
      var re = /\[aria-label="([^"]*)"\]/g, m, av = [];
      while ((m = re.exec(ar)) !== null) av.push(m[1]);
      LANGS.forEach(function (L) {
        var re2 = /\[aria-label="([^"]*)"\]/g, tv = [];
        while ((m = re2.exec(entry[L] || '')) !== null) tv.push(m[1]);
        av.forEach(function (a, i) { if (tv[i]) addSeg(a, tv[i], L, false); });
      });
      return;
    }
    var aSegs = segs(ar);
    LANGS.forEach(function (L) {
      var tSegs = segs(entry[L] || '');
      if (tSegs.length !== aSegs.length) return; // misaligned: skip, never guess
      aSegs.forEach(function (a, i) { addSeg(a, tSegs[i], L, alt); });
    });
  });
  var KEYS = Object.keys(D).sort(function (a, b) { return b.length - a.length; });
  function norm(v) {
    v = String(v || '').toLowerCase().split(/[-_]/)[0];
    return SUPPORTED.indexOf(v) > -1 ? v : '';
  }
  // Saved choice first, then the wallet key, then document lang. Document
  // lang alone is not trusted: boot/sync can set it from another device.
  function detect() {
    try {
      return norm(localStorage.getItem('fxmt-lang-choice')) ||
             norm(localStorage.getItem('fxmt-wallet-language')) ||
             norm(document.documentElement.lang) || 'ar';
    } catch (e) {
      return norm(document.documentElement.lang) || 'ar';
    }
  }
  function translateValue(orig, L, ctxId) {
    if (!L || L === 'ar') return orig; // Arabic: caller restores originals
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(orig);
    if (!m) return orig;
    var core = m[2];
    if (!core || !hasAr(core)) return orig;
    if (ctxId === 'fxmtApAll' && core === 'الكل' && ALT_ALL[L]) {
      return m[1] + ALT_ALL[L] + m[3];
    }
    if (D[core] && D[core][L]) return m[1] + D[core][L] + m[3];
    // Runtime-concatenated fragments, e.g. «أحدث إصدار مثبت (2.4.48)»,
    // «تم إرسال الإشعار إلى 3 جهاز ✅», «فتح قسم الرئيسية» (aria-label).
    // Only when the value starts with a known segment, and only replace
    // segments bounded by non-Arabic characters, so ordinary Arabic
    // content (notification bodies etc.) is never mangled word by word.
    var starts = false;
    for (var i = 0; i < KEYS.length; i++) {
      if (core.indexOf(KEYS[i]) === 0) { starts = true; break; }
    }
    if (!starts) return orig;
    var out = core;
    KEYS.forEach(function (k) {
      if (k.length < 2 || !D[k][L] || D[k][L] === k) return;
      var idx = 0;
      while (true) {
        idx = out.indexOf(k, idx);
        if (idx === -1) break;
        var before = idx > 0 ? out.charAt(idx - 1) : '';
        var after = idx + k.length < out.length ? out.charAt(idx + k.length) : '';
        if (hasAr(before) || hasAr(after)) { idx += k.length; continue; }
        out = out.slice(0, idx) + D[k][L] + out.slice(idx + k.length);
        idx += D[k][L].length;
      }
    });
    return m[1] + out + m[3];
  }
  // Remember every node's/attribute's Arabic original (and what we last
  // applied) so switching back to Arabic restores it exactly, and so a
  // value the app itself changes (status toggles, counts) is re-baselined
  // instead of being stuck on our old translation.
  var textRec = new WeakMap(), attrRec = new WeakMap(), lastLang = '';
  function processText(n, L) {
    var cur = n.nodeValue;
    if (cur == null) return;
    var rec = textRec.get(n);
    if (!rec || (cur !== rec.applied && cur !== rec.orig)) {
      rec = { orig: cur, applied: cur };
      textRec.set(n, rec);
    }
    var p = n.parentElement;
    var next = translateValue(rec.orig, L, p ? p.id : '');
    if (next !== cur) n.nodeValue = next;
    rec.applied = next;
  }
  function processAttr(el, name, L) {
    var cur = el.getAttribute(name);
    if (cur == null) return;
    var recs = attrRec.get(el);
    if (!recs) { recs = {}; attrRec.set(el, recs); }
    var rec = recs[name];
    if (!rec || (cur !== rec.applied && cur !== rec.orig)) {
      rec = { orig: cur, applied: cur };
      recs[name] = rec;
    }
    var next = translateValue(rec.orig, L, el.id || '');
    if (next !== cur) el.setAttribute(name, next);
    rec.applied = next;
  }
  function apply() {
    if (!document.body) return;
    var L = detect();
    if (L === 'ar' && lastLang === 'ar') return; // already original; no churn
    lastLang = L;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var n, nodes = [];
    while ((n = w.nextNode()) !== null) nodes.push(n);
    nodes.forEach(function (node) {
      var p = node.parentElement;
      if (p && p.closest &&
          p.closest('script,style,textarea,[contenteditable="true"]')) return;
      processText(node, L);
    });
    var els = document.querySelectorAll('[placeholder],[aria-label],[title]');
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        ['placeholder', 'aria-label', 'title'].forEach(function (name) {
          if (el.hasAttribute(name)) processAttr(el, name, L);
        });
      })(els[i]);
    }
  }
  apply();
  setInterval(apply, 800);
  try {
    new MutationObserver(function () { apply(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  } catch (e) {}
` +
  '})();</script>';
// Same build-time syntax gate as startup/inject above: these two scripts
// were previously appended unchecked, so a bad escape could kill them
// silently in a published APK.
for (const m of (fxmtLangGuard + fxmtI18n).matchAll(/<script id="(fxmt-[^"]+)">([\s\S]*?)<\/script>/g)) {
  try { new Function(m[2]); }
  catch (e) { throw new Error(`Injected script ${m[1]} has a syntax error: ${e.message}`); }
}
// FXMT native Google bridge — snippet to insert into scripts/prepare-web.mjs
// (app branch only). It injects window.FXMTNativeGoogleSignIn into the
// generated www/index.html copy. The platform file itself is not changed.
//
// How to wire it in prepare-web.mjs (after `html` is final, before writeFile):
//   html = injectFxmtNativeGoogleBridge(html);
//
// The injection is idempotent: if the marker id is already present the
// html is returned unchanged, so re-running prepare:web never duplicates it.
//
// At runtime the injected script defines the bridge ONLY on a native
// Capacitor platform. In a normal browser window.FXMTNativeGoogleSignIn
// stays undefined, so the platform keeps using its web Google flow.
//
// Plugin API (@capgo/capacitor-social-login v7, for Capacitor 7):
//   SocialLogin.initialize({ google: { webClientId, mode: 'online' } })
//   SocialLogin.login({ provider: 'google', options: {} })
//     -> { result: { idToken, ... } }   (online mode)
// The platform has no bundler/imports, so the plugin is reached through
// the native bridge registry: window.Capacitor.Plugins.SocialLogin
// (the plugin registers itself under the name "SocialLogin").
// `webClientId` is the Google *Web application* OAuth client ID — the
// same value a backend uses as the idToken audience (serverClientId).
// It is NOT the Android OAuth client ID, and no client secret is used.

const FXMT_GOOGLE_BRIDGE_ID = "fxmt-native-google-bridge";

function injectFxmtNativeGoogleBridge(html) {
  if (html.includes(`id="${FXMT_GOOGLE_BRIDGE_ID}"`)) return html;
  const bridge = `<script id="${FXMT_GOOGLE_BRIDGE_ID}">
(function () {
  if (window.FXMTNativeGoogleSignIn) return;
  var Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;
  // Google Web OAuth client ID (public). Never a client secret.
  var WEB_CLIENT_ID = '460572917731-qacb7pisso3l0hu6dmq34c0i3beu9pvt.apps.googleusercontent.com';
  var initPromise = null;
  function plugin() {
    return Cap.Plugins && Cap.Plugins.SocialLogin;
  }
  function ensureInitialized() {
    if (initPromise) return initPromise;
    var SocialLogin = plugin();
    if (!SocialLogin) {
      return Promise.reject(new Error('SocialLogin plugin is not available in this app build'));
    }
    if (!WEB_CLIENT_ID || WEB_CLIENT_ID.indexOf('.apps.googleusercontent.com') === -1) {
      return Promise.reject(new Error('Google Web client ID is not configured yet'));
    }
    initPromise = Promise.resolve(
      SocialLogin.initialize({
        google: { webClientId: WEB_CLIENT_ID, mode: 'online' }
      })
    ).catch(function (err) {
      initPromise = null; // allow a retry on the next tap
      throw err;
    });
    return initPromise;
  }
  window.FXMTNativeGoogleSignIn = function () {
    return ensureInitialized()
      .then(function () {
        return plugin().login({ provider: 'google', options: {} });
      })
      .then(function (res) {
        var result = res && res.result ? res.result : res;
        var idToken = result && result.idToken;
        if (!idToken) throw new Error('Google did not return an ID token');
        return { idToken: idToken };
      });
  };
})();
</script>`;
  if (html.includes("</body>")) return html.replace("</body>", `${bridge}\n</body>`);
  return html + bridge;
}

html = html.includes("</body>")
  ? html.replace("</body>", inject + fxmtLangGuard + fxmtI18n + "</body>")
  : html + inject + fxmtLangGuard + fxmtI18n;
html = injectFxmtNativeGoogleBridge(html);

// Build gate (v2.5.4 root fix): the version regex inside the inject
// template literal once lost its backslashes (/^d+.d+.d+$/ in the
// published APK), so checkUpdate rejected every real version and the
// update card could never appear. Verify the FINAL html that ships
// inside the APK, and simulate the updater's version validation with
// the regex extracted from that html. Fail the build on any mismatch.
{
  const good = String.raw`/^\d+\.\d+\.\d+$/`;
  const bad = "/^d+.d+.d+$/";
  const goodCount = html.split(good).length - 1;
  if (goodCount < 3) throw new Error(`Updater gate: expected >=3 correct version regexes in platform.html, found ${goodCount}`);
  if (html.includes(bad)) throw new Error("Updater gate: broken version regex /^d+.d+.d+$/ present in platform.html");
  const m = html.match(/!j \|\| !(\/[^/]+\/)\.test\(String\(j\.version/);
  if (!m) throw new Error("Updater gate: checkUpdate validInfo regex not found in platform.html");
  const re = eval(m[1]);
  for (const v of ["2.5.4", "2.5.10", "3.0.0"]) {
    if (!re.test(v)) throw new Error(`Updater gate: validInfo rejects real version ${v}`);
  }
  for (const v of ["", "2.5", "v2.5.4", "2.5.x", "ddd"]) {
    if (re.test(v)) throw new Error(`Updater gate: validInfo accepts invalid version ${JSON.stringify(v)}`);
  }
  if (!html.includes("function checkUpdate(manual)")) throw new Error("Updater gate: checkUpdate missing from platform.html");
  if (!html.includes("fgUpdateCheckBusy")) throw new Error("Updater gate: foreground update recheck missing from platform.html");
  if (html.includes("versionedApkUrl")) throw new Error("Updater gate: undefined versionedApkUrl present in platform.html");
  // Tap simulation (v2.5.6): extract the real updater functions from the
  // FINAL html, run startDownload with mock plugins, and assert the
  // background download is invoked with the mirror URL. Card appearance
  // alone once hid a dead button (undefined function on tap).
  {
    const extractFn = (name) => {
      const i = html.indexOf("function " + name + "(");
      if (i < 0) throw new Error("Updater gate: function " + name + " not found");
      let depth = 0, j = html.indexOf("{", i);
      for (let k = j; k < html.length; k++) {
        if (html[k] === "{") depth++;
        else if (html[k] === "}" && --depth === 0) return html.slice(i, k + 1);
      }
      throw new Error("Updater gate: unbalanced function " + name);
    };
    const calls = [];
    const Cap = { Plugins: {
      Filesystem: { downloadFile: () => Promise.resolve({}) },
      FileOpener: { open: () => Promise.resolve({}) },
      FxmtUpdate: {
        cancel: () => Promise.resolve({}),
        start: (o) => { calls.push(o); return Promise.resolve({}); },
        status: () => Promise.resolve({ state: "running", bytes: 1, total: 2 })
      }
    }};
    const sandbox = {
      Cap, console, setInterval: () => 0, clearInterval: () => {},
      setTimeout: () => 0, clearTimeout: () => {},
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      document: { getElementById: () => null, createElement: () => ({ style: {}, querySelector: () => null }), body: { appendChild: () => {} } },
      window: {}
    };
    sandbox.window = sandbox;
    const code = [
      'var APK = "https://compsaan.github.io/FXMTGlobal/download.html";',
      'var CURRENT = ' + JSON.stringify(appVersion) + ';',
      'var latestInfo = null;',
      extractFn("apkFileName"), extractFn("isFinalVersion"), extractFn("apkUrls"),
      extractFn("parts"), extractFn("newer"), extractFn("updatePlugin"),
      // stubs for UI helpers startBgDownload/watch touch after start()
      'function saveDlState(){} function watchBgDownload(){} function startReadyWatcher(){}',
      'function showBgError(){} function browserDownload(u){ throw new Error("browser fallback hit: " + u); }',
      extractFn("startBgDownload"), extractFn("startDownload"),
      'startDownload("2.5.8", { apkSize: 13226733 });'
    ].join("\n");
    const vm = await import("node:vm");
    vm.createContext(sandbox);
    vm.runInContext(code, sandbox);
    await new Promise(r => setTimeout(r, 50));
    const expect = "https://cdn.jsdelivr.net/gh/compsaan/FXMTGlobal@downloads-final/FXMT-Global-2.5.8.apk";
    if (!calls.length || calls[0].url !== expect) {
      throw new Error("Updater gate: tap simulation did not start background download with mirror URL, got " + JSON.stringify(calls));
    }
    console.log("updater tap gate OK: startDownload -> background download " + calls[0].url);
    // Error-path gate (v2.5.7): download failure must surface the clear
    // error card, never silence. Assert the status-failure path exists
    // in the final html and simulate start() rejecting on every URL.
    if (!html.includes("statusFailures >= 5") && !html.includes("statusFailures < 5")) {
      throw new Error("Updater gate: status-failure error path missing from platform.html");
    }
    {
      const errCalls = [];
      const Cap2 = { Plugins: {
        Filesystem: { downloadFile: () => Promise.resolve({}) },
        FileOpener: { open: () => Promise.resolve({}) },
        FxmtUpdate: {
          cancel: () => Promise.resolve({}),
          start: () => Promise.reject(new Error("mock download failure")),
          status: () => Promise.resolve({ state: "failed" })
        }
      }};
      const sandbox2 = {
        Cap: Cap2, console, setInterval: () => 0, clearInterval: () => {},
        setTimeout: () => 0, clearTimeout: () => {},
        localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
        document: { getElementById: () => null, createElement: () => ({ style: {}, querySelector: () => null }), body: { appendChild: () => {} } },
        window: {}, __errCalls: errCalls
      };
      sandbox2.window = sandbox2;
      const code2 = [
        'var APK = "https://compsaan.github.io/FXMTGlobal/download.html";',
        'var CURRENT = ' + JSON.stringify(appVersion) + ';',
        'var latestInfo = null;',
        extractFn("apkFileName"), extractFn("isFinalVersion"), extractFn("apkUrls"),
        extractFn("parts"), extractFn("newer"), extractFn("updatePlugin"),
        'function saveDlState(){} function watchBgDownload(){} function startReadyWatcher(){}',
        'function showBgError(v){ __errCalls.push(v); } function browserDownload(u){ throw new Error("browser fallback hit: " + u); }',
        extractFn("startBgDownload"), extractFn("startDownload"),
        'startDownload("2.5.8", { apkSize: 13226733 });'
      ].join("\n");
      vm.createContext(sandbox2);
      vm.runInContext(code2, sandbox2);
      await new Promise(r => setTimeout(r, 50));
      if (!errCalls.length || errCalls[0] !== "2.5.8") {
        throw new Error("Updater gate: download failure did not surface error card, got " + JSON.stringify(errCalls));
      }
      console.log("updater error gate OK: download failure -> clear error card");
    }
  }
  console.log(`updater gate OK: ${goodCount} correct version regexes, validInfo simulation passed`);
}

await writeFile(join(www, "platform.html"), html);
const startupPage = `<!doctype html><html lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>FXMT Global</title><style>html,body{margin:0;height:100%;background:#fff}body{display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}.iconbox{width:155px;height:155px;border:3px solid #0147ff;border-radius:24%;overflow:hidden;box-sizing:border-box}img{width:100%;height:100%;display:block;object-fit:cover;transform:scale(1.24)}.name{margin-top:38px;font-size:27px;font-weight:700;color:#000}.dots{position:absolute;left:50%;bottom:15vh;transform:translateX(-50%);display:flex;gap:16px}.dots span{width:14px;height:14px;border-radius:50%;background:#0147ff;animation:b 1.1s ease-in-out infinite}.dots span:nth-child(3){background:#93c5fd}.dots span:nth-child(2){background:#3b82f6;animation-delay:.15s}.dots span:nth-child(3){animation-delay:.3s}@keyframes b{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}} body.dark{background:#11091e}body.dark .name{color:#fff}body.dark .dots span{background:#d946ef}body.dark .dots span:nth-child(2){background:#c084fc}body.dark .dots span:nth-child(3){background:#e9d5ff}</style></head><body><div class="iconbox"><img src="${startupIcon}" alt=""></div><div class="name">FXMT Global</div><iframe src="platform.html" style="position:absolute;width:1px;height:1px;opacity:0;border:0"></iframe><div class="dots"><span></span><span></span><span></span></div><script>try{var _v=null;for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf("fxmtAssetsTheme")===0){var val=localStorage.getItem(k);if(val==="light"||val==="dark")_v=val}}if(_v==="dark"||(!_v&&matchMedia("(prefers-color-scheme: dark)").matches))document.body.classList.add("dark")}catch(e){} try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf("fxmtAssetsTheme")===0)localStorage.setItem("fxmt-theme-backup:"+k,localStorage.getItem(k))}}catch(e){} setTimeout(function(){location.replace("platform.html")},1200);</script></body></html>`;
await writeFile(indexPath, startupPage);
console.log("injected Android safe-area + back-button fixes into www/index.html");
