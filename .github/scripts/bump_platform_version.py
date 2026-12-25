import hashlib, json, subprocess, pathlib
before=pathlib.Path("index.html").read_bytes()
assert hashlib.sha256(before).hexdigest()=="6e3c295e091b399d3f15b6347d66adce82a6a71437fb70fd5e4f1b2b372f2c46", "base index hash mismatch"
ORIGINAL_BUMP='import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n'

import pathlib, sys
p=pathlib.Path("index.html"); out=p.read_text(encoding="utf-8")
def sub(old,new,count,label):
    global out
    n=out.count(old)
    assert n==count, f"ANCHOR FAIL {label}: expected {count}, found {n}"
    out=out.replace(old,new); print("ok",label,n)
sub('"https://compsaan.github.io/FXMTGlobal/download.html"',
    '"https://compsaan.github.io/FXMTGlobal/download.html?from=link"',2,"fallback from=link")
sub('            const versionSources = [\n              "https://cdn.jsdelivr.net/gh/compsaan/FXMTGlobal@main/app-download.json",',
    '            const versionSources = [\n              "app-download.json",\n              "https://cdn.jsdelivr.net/gh/compsaan/FXMTGlobal@main/app-download.json",',1,"button Pages first")
sub('          var versionSources=[\n            "https://cdn.jsdelivr.net/gh/compsaan/FXMTGlobal@main/app-download.json",',
    '          var versionSources=[\n            "app-download.json",\n            "https://cdn.jsdelivr.net/gh/compsaan/FXMTGlobal@main/app-download.json",',1,"banner Pages first")
sub('{ cache: "no-store" }, 2500','{ cache: "no-store" }, 7000',1,"button 7s")
sub('{cache:"no-store"},2500','{cache:"no-store"},7000',1,"banner 7s")
p.write_text(out,encoding="utf-8")

after=pathlib.Path("index.html").read_bytes()
assert hashlib.sha256(after).hexdigest()=="606afde8012487f51577006e375c1eea2ada8661dac3c46951df28c31182a28f", "patched index hash mismatch"
vp=pathlib.Path("platform-version.json"); d=json.loads(vp.read_text())
a,b,c=d["version"].split("."); d["version"]=f"{a}.{b}.{int(c)+1}"; d["initialized"]=True
import datetime; d["updatedAt"]=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d"); d["sourceCommit"]=""
vp.write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n")
pathlib.Path(".github/scripts/bump_platform_version.py").write_text(ORIGINAL_BUMP,encoding="utf-8")
subprocess.run(["git","config","user.name","github-actions[bot]"],check=True)
subprocess.run(["git","config","user.email","41898282+github-actions[bot]@users.noreply.github.com"],check=True)
subprocess.run(["git","add","index.html","platform-version.json",".github/scripts/bump_platform_version.py"],check=True)
subprocess.run(["git","commit","-m","fix: browser download never shows transition instructions [skip ci]"],check=True)
subprocess.run(["git","push","origin","HEAD:main"],check=True)
print("published download-link fix",d["version"])
