import hashlib, json, subprocess, sys, pathlib
before=pathlib.Path("index.html").read_bytes()
assert hashlib.sha256(before).hexdigest()=="923ca50e4f20b80907726813319d486fa212c059f7dee510450a9cb93b1316f1", "base index hash mismatch"
ORIGINAL_BUMP='import json\nimport os\nimport re\nfrom datetime import datetime, timezone\nfrom pathlib import Path\n\n\nversion_path = Path("platform-version.json")\ndata = json.loads(version_path.read_text(encoding="utf-8"))\n\ncurrent = str(data.get("version", ""))\nmatch = re.fullmatch(r"(\\d+)\\.(\\d+)\\.(\\d+)", current)\nif not match:\n    raise SystemExit(f"Invalid platform version: {current!r}")\n\nif data.get("initialized"):\n    major, minor, patch = (int(part) for part in match.groups())\n    data["version"] = f"{major}.{minor}.{patch + 1}"\nelse:\n    # Keep the initial release at 1.0.0 when version tracking is first enabled.\n    data["initialized"] = True\n\ntimestamp = os.environ.get("SOURCE_TIMESTAMP", "")\ntry:\n    updated_at = datetime.fromisoformat(timestamp.replace("Z", "+00:00")).astimezone(timezone.utc)\nexcept ValueError:\n    updated_at = datetime.now(timezone.utc)\n\ndata["updatedAt"] = updated_at.strftime("%Y-%m-%d")\ndata["sourceCommit"] = os.environ.get("SOURCE_SHA", "")\nversion_path.write_text(\n    json.dumps(data, ensure_ascii=False, indent=2) + "\\n",\n    encoding="utf-8",\n)\n'
#!/usr/bin/env python3
"""FXMT login-button spinner patch (approved 2026-12-25).

Base: main index.html 9,168,817 bytes, sha256
923ca50e4f20b80907726813319d486fa212c059f7dee510450a9cb93b1316f1
(platform 2.1.42, app v2.5.2). Every anchor must match exactly once
or the patch aborts. Scope: spinner inside the login button only,
same style as the approved deposit/withdraw submit spinners, the
existing 11-language `loggingIn` sending text, button disabled while
sending (already enforced by setAuthSubmitting). Register/reset
buttons and every other surface are untouched; no appearance change
when not submitting (the CSS rule only applies under .is-submitting
inside #loginForm).
"""
import pathlib
import sys

src = pathlib.Path("index.html").read_text(encoding="utf-8")
out = src


def sub(old, new, label):
    global out
    n = out.count(old)
    if n != 1:
        sys.exit(f"ANCHOR FAIL {label}: expected 1, found {n}")
    out = out.replace(old, new)
    print(f"ok {label}")


# 1) CSS: spinner pseudo-element on the login button only, identical
#    geometry/style/animation to .deposit-submit-spinner.
sub(
    """      .auth-submit.is-submitting {
        opacity: 1;
        filter: none;
      }
""",
    """      .auth-submit.is-submitting {
        opacity: 1;
        filter: none;
      }
      /* Approved exception (2026-12-25): platform spinner inside the
         login button only while signing in, same style as the approved
         deposit/withdraw submit spinners; no spinner elsewhere. */
      #loginForm .auth-submit.is-submitting::before {
        content: "";
        display: inline-block;
        width: 16px;
        height: 16px;
        margin-inline-end: 8px;
        vertical-align: -3px;
        border: 2px solid rgba(255, 255, 255, .42);
        border-top-color: #fff;
        border-radius: 50%;
        animation: depositSubmitSpin .72s linear infinite;
      }
""",
    "login spinner css",
)

# 2) JS: while submitting, only the login button swaps its label to
#    the existing 11-language loggingIn text (data-submit-label).
#    Register/reset keep their original label, as before. The button
#    is already disabled by setAuthSubmitting; restoring the label on
#    finish already happens in the else branch.
sub(
    """          button.setAttribute("data-submitting", "true");
          button.setAttribute("aria-busy", "true");
          /* Keep the original label fully visible while the request is in
             flight; button.disabled above is only the silent guard
             against a double submit. */
""",
    """          button.setAttribute("data-submitting", "true");
          button.setAttribute("aria-busy", "true");
          /* Login button only (approved 2026-12-25): show the spinner
             (CSS above) with the 11-language loggingIn text while the
             request is in flight; button.disabled above guards against
             a double submit. Other auth buttons keep their original
             label fully visible, with no spinner. */
          if (button.dataset.i18n === "loginSubmit") {
            button.textContent = t(button.dataset.submitLabel || "loggingIn");
          }
""",
    "login submitting label",
)

# 3) Language change mid-login keeps the loggingIn text (in the new
#    language) instead of reverting to the idle login label; other
#    submitting buttons behave exactly as before.
sub(
    """        document.querySelectorAll('[data-submitting="true"]').forEach((button) => {
          button.textContent = t(button.dataset.i18n);
        });
""",
    """        document.querySelectorAll('[data-submitting="true"]').forEach((button) => {
          button.textContent = t(button.dataset.i18n === "loginSubmit"
            ? (button.dataset.submitLabel || "loggingIn")
            : button.dataset.i18n);
        });
""",
    "login label on language change",
)

pathlib.Path("index.html").write_text(out, encoding="utf-8")
print("before bytes", len(src.encode()), "after bytes", len(out.encode()),
      "delta", len(out.encode()) - len(src.encode()))

after=pathlib.Path("index.html").read_bytes()
assert hashlib.sha256(after).hexdigest()=="6e3c295e091b399d3f15b6347d66adce82a6a71437fb70fd5e4f1b2b372f2c46", "patched index hash mismatch"
vp=pathlib.Path("platform-version.json"); d=json.loads(vp.read_text())
a,b,c=d["version"].split("."); d["version"]=f"{a}.{b}.{int(c)+1}"; d["initialized"]=True
import datetime; d["updatedAt"]=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d"); d["sourceCommit"]=""
vp.write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n")
pathlib.Path(".github/scripts/bump_platform_version.py").write_text(ORIGINAL_BUMP,encoding="utf-8")
subprocess.run(["git","config","user.name","github-actions[bot]"],check=True)
subprocess.run(["git","config","user.email","41898282+github-actions[bot]@users.noreply.github.com"],check=True)
subprocess.run(["git","add","index.html","platform-version.json",".github/scripts/bump_platform_version.py"],check=True)
subprocess.run(["git","commit","-m","feat: login button spinner on platform link [skip ci]"],check=True)
subprocess.run(["git","push","origin","HEAD:main"],check=True)
print("published login spinner platform",d["version"])
