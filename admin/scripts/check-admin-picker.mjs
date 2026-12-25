// Build gate: simulate picker tap/open/select/fill + quick schedule from the
// exact index.html given (source or extracted from published APK).
import fs from 'node:fs';
import vm from 'node:vm';
const file = process.argv[2];
if (!file) { console.error('usage: check-admin-picker.mjs <index.html>'); process.exit(2); }
const html = fs.readFileSync(file, 'utf8');
const fail = m => { console.error('PICKER GATE FAIL:', m); process.exit(1); };
// element must exist before script; picker code inside app closure
if (!(html.indexOf('id="userPicker"') > -1 && html.indexOf('id="userPicker"') < html.indexOf('<script>'))) fail('#userPicker not before <script>');
const closureEnd = html.lastIndexOf('})();');
if (!(html.indexOf('$("pickUsersBtn")') > -1 && html.indexOf('$("pickUsersBtn")') < closureEnd)) fail('picker code outside app closure');
// extract picker block
const start = html.indexOf('/* v1.5.4 complete user picker');
const end = html.indexOf('\n})();', start);
if (start < 0 || end < 0) fail('picker block not found');
const block = html.slice(start, end);
// fake DOM
function el(id){ return {id,value:'',innerHTML:'',dataset:{},classList:{_s:new Set(['hidden']),add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)}},
  _ls:{},addEventListener(t,f){this._ls[t]=f},querySelectorAll(sel){ return this._q ? this._q(sel) : []; }}; }
const els={}; ['usersInput','userChips','pickSearch','pickList','pickUsersBtn','userPicker','pickDone','pickCancel','scheduleAtInput'].forEach(id=>els[id]=el(id));
let checkboxes=[];
els.pickList._q=()=>checkboxes;
els.userChips._q=()=>[];
const quickBtn={dataset:{quick:'5'},onclick:null};
let apiPayload=null;
const sandbox={
  $:id=>els[id], secret:'TESTSECRET',
  esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),
  api:(payload)=>{apiPayload=payload;return Promise.resolve({success:true,users:[
    {username:'alice',deviceCount:2,appVersion:'2.5.7',updatedAt:'x'},
    {username:'bob',deviceCount:1,appVersion:'2.5.6',updatedAt:'y'}]});},
  document:{querySelectorAll:sel=>sel==='[data-quick]'?[quickBtn]:[]},
  window:{}, console, Date, Intl, Number, String, Array, Promise,
  v150ScheduleAtHint:()=>{sandbox._hint=true;},
};
vm.createContext(sandbox);
vm.runInContext(block, sandbox);
if (typeof els.pickUsersBtn.onclick!=='function') fail('pickUsersBtn not bound');
await els.pickUsersBtn.onclick();
await new Promise(r=>setTimeout(r,10));
if (!apiPayload || apiPayload.action!=='adminListPushUsers' || apiPayload.secret!=='TESTSECRET') fail('endpoint not called with secret');
if (els.userPicker.classList.contains('hidden')) fail('sheet did not open');
if (!els.pickList.innerHTML.includes('alice') || !els.pickList.innerHTML.includes('bob')) fail('list not rendered: '+els.pickList.innerHTML);
// simulate selecting alice: rebuild checkbox fakes as render would bind
checkboxes=[{dataset:{pick:'alice'},checked:true,onchange:null}];
// re-render to bind onchange to our fake
sandbox.v152RenderPick ? sandbox.v152RenderPick() : null;
// render replaced innerHTML and bound querySelectorAll result (our fake)
if (typeof checkboxes[0].onchange!=='function') fail('checkbox onchange not bound');
checkboxes[0].onchange();
if (els.usersInput.value!=='alice') fail('select did not fill field: '+els.usersInput.value);
if (!els.userChips.innerHTML.includes('alice')) fail('chip not shown');
// quick schedule button
if (typeof quickBtn.onclick!=='function') fail('quick button not bound');
quickBtn.onclick();
if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(els.scheduleAtInput.value)) fail('quick time not set: '+els.scheduleAtInput.value);
if (!sandbox._hint) fail('schedule hint not called');
console.log('PICKER GATE OK: tap opens sheet, endpoint called, list renders, select fills field+chip, quick time sets', els.scheduleAtInput.value);
