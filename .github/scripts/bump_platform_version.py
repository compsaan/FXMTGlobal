import pathlib,hashlib,subprocess,os,json
s=pathlib.Path('index.html').read_text(encoding='utf-8')
assert hashlib.sha256(s.encode()).hexdigest()=='dbeddd41cd030724aa20e33498649702f72e0c5ac604ba4c57a076f86becdaa8','index base mismatch'
def rep(old,new):
 global s
 assert s.count(old)==1,(old[:100],s.count(old)); s=s.replace(old,new)
# watchdog
rep('''        el.querySelector(".fxmt-logout-text").textContent = t("logoutLoading");
        el.hidden = false;
      }
      function fxHideLogoutLoading() {
        const el = document.getElementById("fxmt-logout-loading");
        if (el) el.hidden = true;
      }''','''        el.querySelector(".fxmt-logout-text").textContent = t("logoutLoading");
        el.hidden = false;
        window.clearTimeout(window.__fxmtLogoutLoadingWatchdog);
        window.__fxmtLogoutLoadingWatchdog = window.setTimeout(() => { el.hidden = true; }, 4000);
      }
      function fxHideLogoutLoading() {
        window.clearTimeout(window.__fxmtLogoutLoadingWatchdog);
        const el = document.getElementById("fxmt-logout-loading");
        if (el) el.hidden = true;
      }''')
old='''            button.dataset.fxmtLogoutBusy = "1";
            fxShowLogoutLoading();
            closeAccountDrawer();
            window.__fxmtBackStack.clear();
            const logoutToken = currentSessionToken;
            let serverConfirmed = true;
            if (logoutToken) {
              try {
                await fxConfirmServerLogout(logoutToken);
              } catch (error) {
                serverConfirmed = false;
                try { localStorage.setItem(FXMT_PENDING_LOGOUT_KEY, logoutToken); } catch (storageError) {}
              }
            }
            // إن سُجّل دخول حساب آخر أثناء الانتظار فلا نمسّ جلسته.
            if (currentSessionToken === logoutToken) {
              clearCurrentAuthSession();
              showWelcomeIntro();
              welcomeScreen.classList.remove("is-hidden");
              setTimeout(() => showToast(t(serverConfirmed ? "logoutSuccess" : "logoutServerPending")), 320);
            }
            fxHideLogoutLoading();
            delete button.dataset.fxmtLogoutBusy;
            return;'''
new='''            button.dataset.fxmtLogoutBusy = "1";
            const logoutToken = currentSessionToken;
            try {
              fxShowLogoutLoading();
              try { closeAccountDrawer(); } catch (drawerError) {}
              try { window.__fxmtBackStack.clear(); } catch (stackError) {}
              let serverConfirmed = !logoutToken;
              if (logoutToken) {
                try { localStorage.setItem(FXMT_PENDING_LOGOUT_KEY, logoutToken); } catch (storageError) {}
                const serverPromise = fxConfirmServerLogout(logoutToken)
                  .then(() => true).catch(() => false);
                serverConfirmed = await Promise.race([
                  serverPromise,
                  new Promise((resolve) => window.setTimeout(() => resolve(false), 1500)),
                ]);
              } else {
                await new Promise((resolve) => window.setTimeout(resolve, 650));
              }
              if (currentSessionToken === logoutToken) {
                try {
                  clearCurrentAuthSession();
                  showWelcomeIntro();
                } catch (localError) {
                  try {
                    localStorage.removeItem(authSessionStorageKey);
                    localStorage.removeItem(cachedUserStorageKey);
                  } catch (storageError) {}
                  currentSessionToken = "";
                  currentUser = null;
                }
                welcomeScreen.classList.remove("is-hidden");
                setTimeout(() => showToast(t(serverConfirmed ? "logoutSuccess" : "logoutServerPending")), 320);
              }
            } finally {
              fxHideLogoutLoading();
              delete button.dataset.fxmtLogoutBusy;
            }
            return;'''
rep(old,new)
rep('await apiRequest({ action: "logout", sessionToken: token }, { timeoutMs: 10000 });','await apiRequest({ action: "logout", sessionToken: token }, { timeoutMs: 5000 });')
assert hashlib.sha256(s.encode()).hexdigest()=='42316fa405ad9f4fefb181929c7d0d07fc95850a4671d1194a16726a765dc864','patched mismatch'
pathlib.Path('index.html').write_text(s,encoding='utf-8')
ORIGINAL_BUMP='import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n'
version_path=pathlib.Path('platform-version.json')
data=json.loads(version_path.read_text(encoding='utf-8'))
major,minor,patch_v=(int(x) for x in data['version'].split('.'))
data['version']=f"{major}.{minor}.{patch_v+1}"
from datetime import datetime,timezone
data['updatedAt']=datetime.now(timezone.utc).strftime('%Y-%m-%d')
data['sourceCommit']=os.environ.get('SOURCE_SHA','')
version_path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('platform version',data['version'])
pathlib.Path('.github/scripts/bump_platform_version.py').write_text(ORIGINAL_BUMP,encoding='utf-8')
subprocess.check_call(['git','config','user.name','github-actions[bot]'])
subprocess.check_call(['git','config','user.email','41898282+github-actions[bot]@users.noreply.github.com'])
subprocess.check_call(['git','add','index.html','platform-version.json','.github/scripts/bump_platform_version.py'])
subprocess.check_call(['git','commit','-m','Logout: never hang on server confirmation [skip ci]'])
subprocess.check_call(['git','push','origin','HEAD:main'])
print('pushed')
