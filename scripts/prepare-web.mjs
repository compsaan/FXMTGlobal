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
const inject = `
<style id="fxmt-android-safe-area">
  body { padding-top: env(safe-area-inset-top, 0px); }
  #fxmt-exit-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(16px);background:rgba(17,9,30,.92);color:#fff;padding:10px 18px;border-radius:999px;font-size:14px;z-index:2147483647;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;direction:rtl}
  #fxmt-exit-toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
</style>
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
