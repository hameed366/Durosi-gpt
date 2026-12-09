#!/usr/bin/env python3
"""Project release guard; complements (does not replace) the private official engine."""
import argparse, hashlib, json, pathlib, sys, subprocess
root=pathlib.Path(__file__).resolve().parent.parent
ap=argparse.ArgumentParser()
ap.add_argument("--require-ready",action="store_true")
args=ap.parse_args()
data=json.loads((root/".hameed/release-gates.json").read_text(encoding="utf-8"))
version=json.loads((root/"package.json").read_text())["version"]
paths=[root/"package.json",root/"capacitor.config.ts"]+[
 p for directory in ("www","scripts","tests",".github/workflows") for p in (root/directory).rglob("*")
 if p.is_file() and "out" not in p.relative_to(root).parts and "__pycache__" not in p.parts
]
digest=hashlib.sha256()
for p in sorted(set(paths)):
 digest.update(p.relative_to(root).as_posix().encode()+b"\0")
 digest.update(hashlib.sha256(p.read_bytes()).digest())
fp=digest.hexdigest()
expected={"functions_math","feature_preservation","design_quality","arabic_english","devices","accessibility","performance_security","release_verification"}
rows=data["gates"]
assert len(rows)==8 and {r["id"] for r in rows}==expected,"Incomplete mandatory gate list"
assert all(r["status"] in {"PASS","FAIL","UNTESTED","BLOCKED"} for r in rows)
fresh=data.get("fingerprint")==fp and data.get("version")==version
ready=fresh and all(r["status"]=="PASS" and r["evidence"] for r in rows)
commit=subprocess.run(["git","rev-parse","HEAD"],cwd=root,capture_output=True,text=True).stdout.strip()
report={"version":version,"commit":commit,"fingerprint":fp,"evidence_fresh":fresh,"ready":ready,"gates":rows}
out=root/"reports";out.mkdir(exist_ok=True)
(out/"durusi-release-audit.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print("Durusi release",version,commit,"fingerprint",fp)
for r in rows: print(r["status"],r["title"],"—",r["detail"])
if not fresh: print("BLOCKED: release evidence is absent or stale.")
print("READY" if ready else "NOT READY")
sys.exit(1 if args.require_ready and not ready else 0)
