#!/usr/bin/env python3
"""Verify matched one-off Android compact-prefix A/B APKs."""
import hashlib, json, pathlib, re, sys, zipfile

a, b, out = map(pathlib.Path, sys.argv[1:4])
def hash_entry(z, name):
    h=hashlib.sha256()
    with z.open(name) as f:
        for block in iter(lambda:f.read(1<<20), b""):
            h.update(block)
    return h.hexdigest()
def apk_map(p):
    with zipfile.ZipFile(p) as z:
        names=[n for n in z.namelist() if not n.endswith("/") and not n.startswith("META-INF/")]
        assert len(names)==len(set(names)), "duplicate APK entry"
        return {name:hash_entry(z,name) for name in names}
ma,mb=apk_map(a),apk_map(b)
assert ma.keys()==mb.keys(), "APK member sets differ"
diff=[n for n in ma if ma[n]!=mb[n]]
allowed=[n for n in ma if re.fullmatch(r"lib/[^/]+/libtujia_core\.so",n)]
assert "lib/x86_64/libtujia_core.so" in allowed, "no x86_64 engine"
asset_names=[n for n in ma if n.startswith("assets/")]
dex_names=[n for n in ma if re.fullmatch(r"classes\d*\.dex",n)]
assert asset_names and dex_names, "missing app assets or DEX"
report={"control":str(a),"candidate":str(b),"entries":len(ma),"assets":len(asset_names),"dex":dex_names,
 "differing":diff,"allowed_engine_libraries":allowed,"control_engine":{n:ma[n] for n in allowed},
 "candidate_engine":{n:mb[n] for n in allowed},"all_non_engine_entries_equal":set(diff)==set(allowed)}
out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
print(json.dumps(report,ensure_ascii=False,indent=2))
assert set(diff)==set(allowed), "unexpected differing APK members or native compact flag changed no library"
