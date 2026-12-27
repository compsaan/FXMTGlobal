import pathlib, hashlib, re
base=pathlib.Path('.')
s=(base/'index.html').read_text(encoding='utf-8')
assert hashlib.sha256(s.encode()).hexdigest()=='5abf2033f537c4d3cb13f742889e03d889f73ffb4edceeae495b15d41b1aca47'
orig=s
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(old[:100],s.count(old))
    s=s.replace(old,new)

# --- CSS (theme-aware via existing --sync-* vars, light overrides exist for layer) ---
css = """
.sync-next{margin:4px 0 16px;padding:18px;border:1px solid var(--sync-line);border-radius:var(--sync-radius,16px);background:linear-gradient(145deg,var(--sync-surface-raised),var(--sync-surface));box-shadow:var(--sync-shadow);display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}
.sync-next small{display:block;font-size:11px;color:var(--sync-muted);margin-bottom:6px}
.sync-next strong{font-size:17px}
.sync-next .sync-next-count{font-size:30px;font-weight:800;direction:ltr;font-variant-numeric:tabular-nums;color:var(--sync-primary);line-height:1}
.sync-next .sync-next-when{font-size:11px;color:var(--sync-muted);margin-top:6px;direction:ltr;text-align:end}
.sync-perf{margin-top:22px;border:1px solid var(--sync-line);border-radius:var(--sync-radius,16px);background:var(--sync-surface);padding:16px}
.sync-perf-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}
.sync-perf-head h3{margin:0;font-size:15px}
.sync-perf-stats{display:flex;gap:16px;flex-wrap:wrap;font-size:11px;color:var(--sync-muted)}
.sync-perf-stats b{color:var(--sync-success);direction:ltr;font-variant-numeric:tabular-nums}
.sync-perf-chart{display:flex;align-items:flex-end;gap:8px;height:110px;margin-top:16px;direction:ltr}
.sync-perf-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;height:100%;justify-content:flex-end}
.sync-perf-bar{width:min(34px,80%);border-radius:6px 6px 2px 2px;background:linear-gradient(180deg,var(--sync-primary),var(--sync-primary-strong,var(--sync-primary)));min-height:3px}
.sync-perf-col small{font-size:9px;color:var(--sync-muted);white-space:nowrap}
.sync-perf-col .sync-perf-val{font-size:9px;color:var(--sync-success);font-variant-numeric:tabular-nums;white-space:nowrap}
.sync-auto{display:flex;justify-content:space-between;align-items:center;gap:14px;margin-top:16px;padding:16px;border:1px solid var(--sync-line);border-radius:var(--sync-radius,16px);background:var(--sync-surface)}
.sync-auto strong{font-size:14px;display:block}
.sync-auto small{font-size:11px;color:var(--sync-muted);line-height:1.8;display:block;margin-top:4px}
.sync-auto-toggle{flex:0 0 auto;width:52px;height:30px;border-radius:999px;border:1px solid var(--sync-line);background:var(--sync-bg);position:relative;cursor:pointer;padding:0}
.sync-auto-toggle::after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:22px;height:22px;border-radius:50%;background:var(--sync-muted);transition:.2s}
.sync-auto-toggle[aria-checked="true"]{background:var(--sync-primary);border-color:var(--sync-primary)}
.sync-auto-toggle[aria-checked="true"]::after{transform:translateX(-22px);background:#fff}
html[dir="ltr"] .sync-auto-toggle[aria-checked="true"]::after{transform:translateX(22px)}
"""
rep('<div id="syncSimulationLayer"', '<style id="sync-upgrades">'+css+'</style>\n<div id="syncSimulationLayer"')

# --- HTML: hero after intro, perf+auto before log modal ---
rep('<div class="sync-summary">',
 '<div class="sync-next" id="syncNext"><div><small id="syncNextLabel">الجلسة القادمة</small><strong id="syncNextTitle">—</strong></div><div><div class="sync-next-count" id="syncNextCount">--:--:--</div><div class="sync-next-when" id="syncNextWhen"></div></div></div>\n    <div class="sync-summary">')
rep('<div id="syncLogModal"',
 '''<section class="sync-perf" aria-label="أداء التزامن"><div class="sync-perf-head"><h3>أداء آخر 7 أيام</h3><div class="sync-perf-stats" id="syncPerfStats"></div></div><div class="sync-perf-chart" id="syncPerfChart"></div><div class="sync-empty" id="syncPerfEmpty" hidden>لا توجد جلسات مكتملة بعد لعرض الأداء.</div></section>
    <div class="sync-auto"><div><strong>البدء التلقائي للجلسات</strong><small>عند تفعيله تبدأ الجلسة تلقائياً في موعدها أثناء فتح المنصة أو التطبيق. مقفل افتراضياً.</small></div><button type="button" class="sync-auto-toggle" id="syncAutoToggle" role="switch" aria-checked="false" aria-label="البدء التلقائي للجلسات"></button></div>
    <div id="syncLogModal"''')

# --- JS helpers + state ---
rep("let syncStartPendingIndex=-1, syncStartFailedIndex=-1;",
"""let syncStartPendingIndex=-1, syncStartFailedIndex=-1;
  let renderedPerfKey='';
  const autoKeyFor=()=>{const u=String(user()?.username||'').trim().toLowerCase();return u?'fxmt-sync-auto-start:'+encodeURIComponent(u):'';};
  const autoEnabled=()=>{try{const k=autoKeyFor();return !!k&&localStorage.getItem(k)==='1';}catch(e){return false;}};
  const autoAttemptedKey=()=>{const u=String(user()?.username||'').trim().toLowerCase();return u?'fxmt-sync-auto-attempted:'+encodeURIComponent(u):'';};""")

# --- render: hero + perf + auto toggle state (insert before notice line) ---
rep("    const notice=complete.length?",
"""    { // prominent next-session countdown (real schedule, server clock)
      const label=el('syncNextLabel'),title=el('syncNextTitle'),count=el('syncNextCount'),when=el('syncNextWhen');
      const running=view.trades.findIndex(t=>t.status==='running');
      const avail=view.trades.findIndex(t=>t.status!=='completed'&&now>=t.start&&now<t.start+E.AVAILABILITY);
      const upcoming=view.trades.findIndex(t=>t.status!=='completed'&&now<t.start);
      if(running>=0){label.textContent='الجلسة الجارية الآن';title.textContent=symbols[running];count.textContent=duration(E.begin(view.trades[running])+E.DURATION-now);when.textContent='تنتهي خلال';}
      else if(avail>=0){label.textContent='جلسة متاحة الآن';title.textContent=symbols[avail];count.textContent=duration(view.trades[avail].start+E.AVAILABILITY-now);when.textContent='متاحة حتى '+new Date(view.trades[avail].start+E.AVAILABILITY).toISOString().slice(11,16)+' UTC';}
      else if(upcoming>=0){label.textContent='الجلسة القادمة';title.textContent=symbols[upcoming];count.textContent=duration(view.trades[upcoming].start-now);when.textContent=new Date(view.trades[upcoming].start).toISOString().slice(11,16)+' UTC';}
      else{const tomorrow=E.slotTime(E.localDay(now+E.DAY),E.SLOTS[0]);label.textContent='الجلسة القادمة';title.textContent=symbols[0];count.textContent=duration(tomorrow-now);when.textContent=new Date(tomorrow).toISOString().slice(11,16)+' UTC';}
    }
    { // performance chart from real completed-session history (last 7 days)
      const rows=mergeSyncHistoryRows(readLog(),String(user()?.username||''));
      const byDay={};let total=0,best=0;
      rows.forEach(r=>{const d=String(r.day||'').slice(0,10);const p=Number(r.profitUSDT)||0;if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(d)||p<=0)return;byDay[d]=(byDay[d]||0)+p;});
      const days=[];for(let i=6;i>=0;i--){const d=E.localDay(now-i*E.DAY);days.push({day:d,profit:byDay[d]||0});}
      days.forEach(d=>{total+=d.profit;if(d.profit>best)best=d.profit;});
      const sessions=rows.filter(r=>days.some(d=>d.day===String(r.day||'').slice(0,10))).length;
      const perfKey=JSON.stringify([days,balanceHidden,sessions]);
      if(perfKey!==renderedPerfKey){renderedPerfKey=perfKey;
        el('syncPerfEmpty').hidden=total>0;
        el('syncPerfChart').style.display=total>0?'flex':'none';
        el('syncPerfStats').innerHTML='<span>إجمالي الربح <b>'+(balanceHidden?'••••••':'+'+flexible(total)+' USDT')+'</b></span><span>الجلسات <b>'+sessions+'</b></span><span>أفضل يوم <b>'+(balanceHidden?'••••••':'+'+flexible(best)+' USDT')+'</b></span>';
        el('syncPerfChart').innerHTML=days.map(d=>'<div class="sync-perf-col"><span class="sync-perf-val">'+(d.profit>0?(balanceHidden?'••••':'+'+flexible(d.profit)):'')+'</span><div class="sync-perf-bar" style="height:'+(best?Math.max(3,Math.round(d.profit/best*72)):3)+'px"></div><small>'+d.day.slice(5)+'</small></div>').join('');
      }
      const tog=el('syncAutoToggle');if(tog)tog.setAttribute('aria-checked',String(autoEnabled()));
    }
    const notice=complete.length?""")

# --- refactor start handler into callable + auto-start ---
rep("  el('syncTrades').addEventListener('click',async event=>{\n    const button=event.target.closest('[data-sync-trade]');if(!button)return;",
    "  async function startSyncSession(index,button){\n    button=button||el('syncTrades').querySelector('[data-sync-trade=\"'+index+'\"]')||document.createElement('button');")
rep("    const index=Number(button.dataset.syncTrade),now=syncNow(),capital=balanceCents();",
    "    const now=syncNow(),capital=balanceCents();")
# close function + wire click + toggle + auto check after handler end marker
rep("""  });
  document.addEventListener('keydown',event=>{if(layer.hidden)return;if(event.key==='Escape'){""",
"""  }
  el('syncTrades').addEventListener('click',event=>{
    const button=event.target.closest('[data-sync-trade]');if(!button||button.disabled)return;
    startSyncSession(Number(button.dataset.syncTrade),button);
  });
  el('syncAutoToggle').addEventListener('click',()=>{
    const k=autoKeyFor();if(!k)return;
    try{localStorage.setItem(k,autoEnabled()?'0':'1');}catch(e){}
    el('syncAutoToggle').setAttribute('aria-checked',String(autoEnabled()));
    if(autoEnabled())maybeAutoStart();
  });
  function maybeAutoStart(){
    if(!autoEnabled()||syncStartInFlight||!user()||navigator.onLine===false)return;
    read();const now=syncNow(),today=currentDay(now);if(!today)return;
    const capital=balanceCents();if(capital<10000)return;
    const idx=today.trades.findIndex(t=>t.status==='waiting'&&now>=t.start&&now<t.start+E.AVAILABILITY);
    if(idx<0)return;
    const attemptId=today.day+'#'+(idx+1);let attempted=[];
    try{attempted=JSON.parse(localStorage.getItem(autoAttemptedKey())||'[]');}catch(e){}
    if(attempted.includes(attemptId))return;
    try{localStorage.setItem(autoAttemptedKey(),JSON.stringify([...attempted.slice(-20),attemptId]));}catch(e){}
    startSyncSession(idx);
  }
  document.addEventListener('keydown',event=>{if(layer.hidden)return;if(event.key==='Escape'){""")
# auto check in tick + background interval
rep("render(now);creditCompleted().then(()=>{if(!layer.hidden)render(syncNow());});}",
    "render(now);maybeAutoStart();creditCompleted().then(()=>{if(!layer.hidden)render(syncNow());});}")
rep("creditCompleted();}},15000);","creditCompleted();maybeAutoStart();}},15000);")

# --- i18n: 10 dictionaries, anchor on previous sync strings ---
trans=[
 ("Next session","Session in progress","Session available now","Ends in","Performance — last 7 days","Total profit","Sessions","Best day","No completed sessions yet to show performance.","Auto-start sessions","When on, each session starts automatically at its time while the platform or app is open. Off by default."),
 ("Prochaine session","Session en cours","Session disponible maintenant","Se termine dans","Performance — 7 derniers jours","Profit total","Sessions","Meilleur jour","Aucune session terminée à afficher.","Démarrage automatique des sessions","Activé, chaque session démarre automatiquement à son heure pendant que la plateforme ou l'application est ouverte. Désactivé par défaut."),
 ("Próxima sesión","Sesión en curso","Sesión disponible ahora","Termina en","Rendimiento — últimos 7 días","Beneficio total","Sesiones","Mejor día","Aún no hay sesiones completadas para mostrar.","Inicio automático de sesiones","Al activarlo, cada sesión comienza automáticamente a su hora mientras la plataforma o la app esté abierta. Desactivado por defecto."),
 ("Nächste Sitzung","Sitzung läuft","Sitzung jetzt verfügbar","Endet in","Leistung — letzte 7 Tage","Gesamtgewinn","Sitzungen","Bester Tag","Noch keine abgeschlossenen Sitzungen.","Sitzungen automatisch starten","Wenn aktiv, startet jede Sitzung automatisch zu ihrer Zeit, solange Plattform oder App geöffnet ist. Standardmäßig aus."),
 ("Sonraki oturum","Oturum devam ediyor","Oturum şimdi kullanılabilir","Bitişine","Performans — son 7 gün","Toplam kâr","Oturumlar","En iyi gün","Gösterilecek tamamlanmış oturum yok.","Oturumları otomatik başlat","Açıkken her oturum, platform veya uygulama açıkken zamanında otomatik başlar. Varsayılan kapalı."),
 ("Próxima sessão","Sessão em curso","Sessão disponível agora","Termina em","Desempenho — últimos 7 dias","Lucro total","Sessões","Melhor dia","Ainda não há sessões concluídas para mostrar.","Início automático das sessões","Quando ativo, cada sessão começa automaticamente na sua hora enquanto a plataforma ou a app estiver aberta. Desativado por defeito."),
 ("Следующая сессия","Сессия идёт","Сессия доступна сейчас","Завершится через","Результат — последние 7 дней","Общая прибыль","Сессии","Лучший день","Завершённых сессий пока нет.","Автозапуск сессий","Когда включено, каждая сессия запускается автоматически в своё время, пока платформа или приложение открыты. По умолчанию выключено."),
 ("下一场次","场次进行中","场次现已开放","结束倒计时","表现 — 最近7天","总利润","场次","最佳单日","暂无已完成场次可显示。","自动开始场次","开启后，平台或应用打开时，每场次会在其时间自动开始。默认关闭。"),
 ("次のセッション","セッション進行中","セッション利用可能","終了まで","パフォーマンス — 過去7日間","総利益","セッション","最高の日","表示できる完了セッションはまだありません。","セッション自動開始","オンにすると、プラットフォームまたはアプリを開いている間、各セッションが時間に自動開始します。デフォルトはオフです。"),
 ("अगला सत्र","सत्र चल रहा है","सत्र अब उपलब्ध है","समाप्ति में","प्रदर्शन — पिछले 7 दिन","कुल लाभ","सत्र","सर्वश्रेष्ठ दिन","दिखाने के लिए कोई पूर्ण सत्र नहीं है।","सत्र स्वतः शुरू करें","चालू होने पर, प्लेटफ़ॉर्म या ऐप खुला रहते हर सत्र अपने समय पर स्वतः शुरू होता है। डिफ़ॉल्ट बंद।"),
]
keys=["الجلسة القادمة","الجلسة الجارية الآن","جلسة متاحة الآن","تنتهي خلال","أداء آخر 7 أيام","إجمالي الربح","الجلسات","أفضل يوم","لا توجد جلسات مكتملة بعد لعرض الأداء.","البدء التلقائي للجلسات","عند تفعيله تبدأ الجلسة تلقائياً في موعدها أثناء فتح المنصة أو التطبيق. مقفل افتراضياً."]
idx=0
def repl(m):
    global idx
    vals=trans[idx];idx+=1
    add=','.join(f'"{k}":"{v}"' for k,v in zip(keys,vals))
    return m.group(0)+','+add
s=re.sub(r'"تعذر البدء":"[^"]*"',repl,s)
print('dict matches',idx);assert idx==10
pathlib.Path('index.html').write_text(s,encoding='utf-8')
print('bytes',len(s.encode()),'delta',len(s.encode())-len(orig.encode()))
print('sha256',hashlib.sha256(s.encode()).hexdigest())
for k in keys: print(k,s.count(k))

assert hashlib.sha256(s.encode()).hexdigest()=='98a05efc4646e8bc4cfc95c5573ebce90329c998b4cf2525b5e64284ec293e23'
import subprocess, os, json
from datetime import datetime, timezone
ORIGINAL_BUMP = 'import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n'
version_path = pathlib.Path("platform-version.json")
data = json.loads(version_path.read_text(encoding="utf-8"))
major, minor, patch_v = (int(x) for x in data["version"].split("."))
data["version"] = f"{major}.{minor}.{patch_v + 1}"
data["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
data["sourceCommit"] = os.environ.get("SOURCE_SHA", "")
version_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("platform version", data["version"])
pathlib.Path(".github/scripts/bump_platform_version.py").write_text(ORIGINAL_BUMP, encoding="utf-8")
subprocess.check_call(["git", "config", "user.name", "github-actions[bot]"])
subprocess.check_call(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"])
subprocess.check_call(["git", "add", "index.html", "platform-version.json", ".github/scripts/bump_platform_version.py"])
subprocess.check_call(["git", "commit", "-m", "Sync upgrades: performance chart, next countdown, auto-start [skip ci]"])
subprocess.check_call(["git", "push", "origin", "HEAD:main"])
print("pushed")
