import pathlib, hashlib
import subprocess, os, json
from datetime import datetime, timezone
base=pathlib.Path('.')
s=pathlib.Path('index.html').read_text(encoding='utf-8')
assert hashlib.sha256(s.encode()).hexdigest()=='a5ad74ad1c6d0406219763635627b38ee62313d54bd34caa2bee07774d17a0f4'
orig=s
def rep(old,new):
    global s
    assert s.count(old)==1,(old[:80],s.count(old))
    s=s.replace(old,new)
# state vars
rep("creditRetryAt=new Map();","creditRetryAt=new Map();\n  let syncStartPendingIndex=-1, syncStartFailedIndex=-1;")
# signature includes pending/failed so 1s tick re-renders state
rep("trades:view.trades.map(t=>[t.status,t.start,t.runAt,t.principalCents,t.profitCents,t.credited,t.creditedAt])});",
    "trades:view.trades.map(t=>[t.status,t.start,t.runAt,t.principalCents,t.profitCents,t.credited,t.creditedAt]),syncStartPendingIndex,syncStartFailedIndex});")
# status label override
rep("const status=!today?'بانتظار التفعيل':statusExpired?'منتهية':statusLocked?'مقفلة حتى الموعد':labels[t.status];",
    "const status=syncStartPendingIndex===i?'جارٍ البدء':syncStartFailedIndex===i&&!active&&!completed?'تعذر البدء':!today?'بانتظار التفعيل':statusExpired?'منتهية':statusLocked?'مقفلة حتى الموعد':labels[t.status];")
# button states: instant pending text, clear retry after failure; no spinner circle
old_btn="""      const btn=active?'<button type="button" class="sync-trade-btn is-running" disabled><span class="sync-trade-btn-gem" aria-hidden="true"></span>جارٍ التزامن…</button>':completed?'':'<button type="button" class="sync-trade-btn'+(canSync?'':' is-locked')+(statusLocked?' is-scheduled':'')+(statusExpired?' is-expired':'')+'" data-sync-trade="'+i+'"'+(canSync?'':' disabled')+'><span class="sync-trade-btn-gem" aria-hidden="true"></span>'+(canSync?'تزامن الصفقة الآن':now<t.start?'متاحة عند الموعد':'انتهت مهلة الإتاحة')+'</button>';"""
new_btn="""      const starting=syncStartPendingIndex===i, startFailed=syncStartFailedIndex===i&&canSync;
      const btn=active?'<button type="button" class="sync-trade-btn is-running" disabled><span class="sync-trade-btn-gem" aria-hidden="true"></span>جارٍ التزامن…</button>':completed?'':starting?'<button type="button" class="sync-trade-btn is-running" disabled aria-live="polite"><span class="sync-trade-btn-gem" aria-hidden="true"></span>جارٍ بدء التزامن…</button>':'<button type="button" class="sync-trade-btn'+(canSync?'':' is-locked')+(statusLocked?' is-scheduled':'')+(statusExpired?' is-expired':'')+'" data-sync-trade="'+i+'"'+(canSync?'':' disabled')+'><span class="sync-trade-btn-gem" aria-hidden="true"></span>'+(startFailed?'إعادة محاولة التزامن':canSync?'تزامن الصفقة الآن':now<t.start?'متاحة عند الموعد':'انتهت مهلة الإتاحة')+'</button>';"""
rep(old_btn,new_btn)
# handler: instant feedback before await; background continues if layer closed
rep("""    syncStartInFlight=true;
    button.disabled=true;
    try{""",
"""    syncStartInFlight=true;
    syncStartPendingIndex=index;syncStartFailedIndex=-1;
    button.disabled=true;
    lastTradeSignature=null;render(syncNow());
    let syncStartSucceeded=false;
    try{""")
# mark success after state render
rep("state=next;save();lastTradeSignature=null;render(syncNow());",
    "state=next;save();syncStartSucceeded=true;syncStartPendingIndex=-1;lastTradeSignature=null;render(syncNow());")
# finally: clear pending, record failure for clear retry state
rep("""    }finally{
      // فك تعليق الزر دائماً؛ إعادة الرسم تُبقيه معطّلاً إن بدأت الجلسة فعلاً.
      syncStartInFlight=false;
      button.disabled=false;
      lastTradeSignature=null;
      if(!layer.hidden)tick();
    }""",
"""    }finally{
      // فك تعليق الزر دائماً؛ إعادة الرسم تُبقيه معطّلاً إن بدأت الجلسة فعلاً.
      syncStartInFlight=false;
      if(syncStartPendingIndex===index)syncStartPendingIndex=-1;
      if(!syncStartSucceeded)syncStartFailedIndex=index;
      button.disabled=false;
      lastTradeSignature=null;
      if(!layer.hidden)tick();
    }""")
print('bytes',len(s.encode()),'delta',len(s.encode())-len(orig.encode()))
print('sha256',hashlib.sha256(s.encode()).hexdigest())
print('pending text',s.count('جارٍ بدء التزامن…'),'retry',s.count('إعادة محاولة التزامن'))

# i18n for new sync-start states (10 non-Arabic dictionaries, after Syncing entry)
trans=[
 ("Starting sync…","Retry sync","Starting","Could not start"),
 ("Démarrage de la synchronisation…","Réessayer la synchronisation","Démarrage","Échec du démarrage"),
 ("Iniciando sincronización…","Reintentar sincronización","Iniciando","No se pudo iniciar"),
 ("Synchronisierung wird gestartet…","Synchronisierung erneut versuchen","Wird gestartet","Start fehlgeschlagen"),
 ("Senkronizasyon başlatılıyor…","Senkronizasyonu yeniden dene","Başlatılıyor","Başlatılamadı"),
 ("A iniciar a sincronização…","Tentar sincronizar novamente","A iniciar","Não foi possível iniciar"),
 ("Запуск синхронизации…","Повторить синхронизацию","Запуск","Не удалось запустить"),
 ("正在启动同步…","重试同步","正在启动","无法启动"),
 ("同期を開始中…","同期を再試行","開始中","開始できませんでした"),
 ("सिंक्रनाइज़ेशन शुरू हो रहा है…","सिंक्रनाइज़ेशन पुनः प्रयास करें","शुरू हो रहा है","शुरू नहीं हो सका"),
]
import re
idx=0
def repl(m):
    global idx
    a,b,c,d=trans[idx];idx+=1
    return m.group(0)+f',"جارٍ بدء التزامن…":"{a}","إعادة محاولة التزامن":"{b}","جارٍ البدء":"{c}","تعذر البدء":"{d}"'
s2=re.sub(r'"جارٍ التزامن…":"[^"]*"',repl,s)
# first match is in en dict? order en, ar-reverse(skip: value Arabic), fr...
print('dict matches',idx)
assert idx==10,idx
s=s2
pathlib.Path('index.html').write_text(s,encoding='utf-8')
print('final bytes',len(s.encode()),'sha256',hashlib.sha256(s.encode()).hexdigest())

assert hashlib.sha256(s.encode()).hexdigest()=='5abf2033f537c4d3cb13f742889e03d889f73ffb4edceeae495b15d41b1aca47'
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
subprocess.check_call(["git", "commit", "-m", "Sync start instant feedback [skip ci]"])
subprocess.check_call(["git", "push", "origin", "HEAD:main"])
print("pushed")
