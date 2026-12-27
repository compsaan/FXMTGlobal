import pathlib,hashlib,subprocess,os,json
from datetime import datetime,timezone
s=pathlib.Path('index.html').read_text(encoding='utf-8')
assert hashlib.sha256(s.encode()).hexdigest()=='98a05efc4646e8bc4cfc95c5573ebce90329c998b4cf2525b5e64284ec293e23'
pathlib.Path('/tmp/_sync_index.html').write_text(s,encoding='utf-8')
import sys
p='/tmp/_sync_index.html'; s=open(p).read(); orig=s
old="""  const symbols=['BTC / USDT','ETH / USDT','SOL / USDT'], marks=[syncMarketIcon('bitcoin'),syncMarketIcon('ethereum'),syncMarketIcon('solana')], styles=['btc','eth','sol'];"""
new="""  const SYNC_COIN_POOL=[['BTC','Bitcoin','bitcoin'],['ETH','Ethereum','ethereum'],['SOL','Solana','solana'],['BNB','BNB','binance'],['XRP','XRP','ripple'],['DOGE','Dogecoin'],['ADA','Cardano'],['TRX','TRON'],['LINK','Chainlink'],['AVAX','Avalanche'],['DOT','Polkadot'],['LTC','Litecoin'],['NEAR','NEAR Protocol'],['UNI','Uniswap'],['ATOM','Cosmos'],['XLM','Stellar'],['ETC','Ethereum Classic'],['FIL','Filecoin'],['APT','Aptos'],['ARB','Arbitrum'],['OP','Optimism'],['INJ','Injective'],['SUI','Sui'],['SEI','Sei'],['TIA','Celestia'],['PEPE','Pepe'],['SHIB','Shiba Inu'],['WIF','dogwifhat'],['HBAR','Hedera'],['ICP','Internet Computer']];
  const syncCoinsForDay=day=>{const parts=String(day||'').split('-').map(Number);const dayNo=parts.length===3?Math.floor(Date.UTC(parts[0],parts[1]-1,parts[2])/86400000):Math.floor(Date.now()/86400000);const anchor=Math.floor(Date.UTC(2026,11,27)/86400000);const offset=((dayNo-anchor)*3%SYNC_COIN_POOL.length+SYNC_COIN_POOL.length)%SYNC_COIN_POOL.length;return [0,1,2].map(i=>SYNC_COIN_POOL[(offset+i)%SYNC_COIN_POOL.length]);};
  const syncCoinIcon=coin=>{if(coin[2]){const m=syncMarketIcon(coin[2]);if(m)return m;}try{const snap=JSON.parse(document.getElementById('fxmt-top-100-snapshot')?.textContent||'[]');const hit=snap.find(x=>String(x.symbol||'').toUpperCase()===coin[0]);if(hit&&hit.image)return '<img class="sync-asset-icon" src="'+hit.image+'" alt="" style="width:100%;height:100%;object-fit:contain;border-radius:50%">';}catch(e){}return '<span style="font-weight:800;font-size:13px">'+coin[0].slice(0,4)+'</span>';};
  const syncDayCoins=day=>{const coins=syncCoinsForDay(day);return {coins,symbols:coins.map(c=>c[0]+' / USDT'),names:coins.map(c=>c[1]),marks:coins.map(syncCoinIcon),styles:coins.map(c=>c[0].toLowerCase())};};
  const todayCoins=syncDayCoins(E.localDay(Date.now()));const symbols=todayCoins.symbols,marks=todayCoins.marks,styles=todayCoins.styles,syncNames=todayCoins.names;"""
assert old in s; s=s.replace(old,new)
# names in render
s=s.replace("(['بيتكوين','إيثيريوم','سولانا'][i])","syncNames[i]")
# pair for credit/log by trade day
s=s.replace("pair:symbols[t.index]","pair:syncDayCoins(d.day).symbols[t.index]")
s=s.replace("pair:symbols[index]","pair:syncDayCoins(startedDay).symbols[index]")
s=s.replace("symbols[Math.max(0,Number(r.tradeNo)-1)]","syncDayCoins(r.day).symbols[Math.max(0,Number(r.tradeNo)-1)]")
# tomorrow countdown title
s=s.replace("title.textContent=symbols[0];count.textContent=duration(tomorrow-now)","title.textContent=syncDayCoins(E.localDay(now+E.DAY)).symbols[0];count.textContent=duration(tomorrow-now)")
assert s!=orig and 'SYNC_COIN_POOL' in s
open(p,'w').write(s); print('patched',len(s))


s=pathlib.Path('/tmp/_sync_index.html').read_text(encoding='utf-8')
assert hashlib.sha256(s.encode()).hexdigest()=='4dd612464b4f36f58bc655bd6f1f89539e3bcbff11bdb30a917608bc5909bb56'
pathlib.Path('index.html').write_text(s,encoding='utf-8')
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
subprocess.check_call(["git", "commit", "-m", "Sync coins: daily rotation of session coins [skip ci]"])
subprocess.check_call(["git", "push", "origin", "HEAD:main"])
print("pushed")
