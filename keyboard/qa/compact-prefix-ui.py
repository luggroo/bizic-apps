#!/usr/bin/env python3
"""Installed-app UI A/B: A-B-B-A fresh processes on a disposable emulator."""
from pathlib import Path
import argparse, hashlib, json, math, os, re, statistics, subprocess, sys, time

ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument("--control",type=Path,required=True)
ap.add_argument("--candidate",type=Path,required=True)
ap.add_argument("--fixture",type=Path,required=True)
ap.add_argument("--out",type=Path,required=True)
args=ap.parse_args()
OUT=args.out.resolve(); OUT.mkdir(parents=True,exist_ok=True)
PKG="biz.tujia.ime"; FIXTURE=PKG+".e2e"; IME=PKG+"/.TujiaIme"
REMOTE="/sdcard/Android/data/"+FIXTURE+"/files"
original={}; original_ime=None; api=35
cases=[]; infrastructure_error=None

def adb(*cmd,check=True,timeout=120):
    r=subprocess.run(["adb",*map(str,cmd)],capture_output=True,timeout=timeout)
    if check and r.returncode:
        raise RuntimeError(f"adb {cmd}: {(r.stdout+r.stderr).decode(errors='replace')}")
    return r.stdout.decode(errors="replace").strip()

def sh(*cmd,**kw): return adb("shell",*cmd,**kw)
def wait_for(func,reason,timeout=30):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        value=func()
        if value:return value
        time.sleep(.25)
    raise RuntimeError("timeout: "+reason)
def get(section,key): return sh("settings","get",section,key)
def put(section,key,value):
    return sh("settings", "delete" if value in ("","null") else "put", section,key,
              *([] if value in ("","null") else [value]))
def save(file,value):
    file.parent.mkdir(parents=True,exist_ok=True)
    file.write_text(value+"\n")
def save_json(file,obj):save(file,json.dumps(obj,indent=2,ensure_ascii=False))
def log(file,*cmd):
    try:save(file,adb(*cmd,check=False))
    except Exception as e:save(file,repr(e))
def installed(pkg):return sh("pm","path",pkg,check=False).startswith("package:")
def uninstall(pkg):
    if installed(pkg):adb("uninstall",pkg)
def install(apk):
    r=adb("install",str(apk.resolve()),timeout=180)
    if "Success" not in r:raise RuntimeError("install: "+r)
def verify_offline():
    sh("cmd","connectivity","airplane-mode","enable")
    sh("cmd","wifi","set-wifi-enabled","disabled")
    wait_for(lambda:get("global","wifi_on")=="0","Wi-Fi disabled")
    wait_for(lambda:get("global","airplane_mode_on")=="1","airplane mode")
    match=wait_for(lambda:re.search(r"(?im)^\s*Active default network:\s*(?:none|null)\s*$",sh("dumpsys","connectivity")),
                   "no default network",60)
    save(OUT/"offline.txt",match.group().strip())
def restore_ime():
    if original_ime:sh("ime","set",original_ime,check=False)
def select():
    wait_for(lambda:IME in sh("ime","list","-a","-s") or PKG+"/"+PKG+".TujiaIme" in sh("ime","list","-a","-s"),
             "target registered")
    sh("ime","enable",IME);sh("ime","set",IME)
    wait_for(lambda:get("secure","default_input_method") in (IME,PKG+"/"+PKG+".TujiaIme"),"selected target IME")
def reset():
    restore_ime()
    sh("am","force-stop",FIXTURE)
    sh("am","force-stop",PKG)
    if "Success" not in sh("pm","clear",PKG):raise RuntimeError("pm clear app")
    wait_for(lambda:not sh("pidof",PKG,check=False),"confirmed cold process")
    select()
def sha(p):
    h=hashlib.sha256()
    with p.open("rb") as f:
        for b in iter(lambda:f.read(1024*1024),b""):h.update(b)
    return h.hexdigest()
def read_jsonl(path):
    if not path.exists():return []
    return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]

def run_case(variant,seq,attempt):
    label=f"{seq:02d}-{variant}/attempt-{attempt}"
    directory=OUT/label;directory.mkdir(parents=True,exist_ok=True)
    reset()
    save(directory/"cold-state.txt","Confirmed target app process absent after pm clear; IME selected before host starts.")
    log(directory/"ime-before.txt","shell","dumpsys","input_method")
    sh("rm","-rf",REMOTE,check=False)
    sh("mkdir","-p",REMOTE,check=False)
    adb("logcat","-c",check=False)
    cmd=["adb","shell","am","instrument","-w","-r","-e","suite","qa-compact-ui",
         "-e","captureFailure","1","-e","freshInstall","true",FIXTURE+"/.KeyboardTest"]
    start=time.monotonic()
    with (directory/"instrumentation.log").open("w") as f:
        try:
            p=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT,timeout=720)
            rc=p.returncode
        except subprocess.TimeoutExpired:
            f.write("\nHOST TIMEOUT\n");rc=124
    elapsed=time.monotonic()-start
    raw=(directory/"instrumentation.log").read_text(errors="replace").replace("\r","")
    print(f"UI lane {label}, {elapsed:.1f}s",flush=True)
    for line in raw.splitlines():
        if "step=" in line or "outcome=" in line or "failure=" in line:print(line,flush=True)
    adb("pull",REMOTE+"/.",str(directory),check=False)
    log(directory/"ime-after.txt","shell","dumpsys","input_method")
    log(directory/"logcat.txt","logcat","-d","-v","threadtime")
    log(directory/"crash.log","logcat","-d","-b","crash")
    rows=read_jsonl(directory/"compact-ui.jsonl")
    passed=rc==0 and "INSTRUMENTATION_RESULT: outcome=PASS" in raw and "INSTRUMENTATION_CODE: -1" in raw
    # A retry is permitted ONLY before any actual key sample, for observed
    # IME-binding/window fixture setup failure. Every failed attempt stays in
    # evidence; an actual key/candidate assertion is never retried away.
    blocked=not rows and ("IME did not become visible" in raw or "Editor did not become the served input field" in raw)
    case={"variant":variant,"seq":seq,"attempt":attempt,"label":label,"seconds":round(elapsed,2),
          "passed":passed,"infrastructure_binding_blocked":blocked,"events":len(rows)}
    save_json(directory/"case.json",case)
    cases.append(case)
    return case

def percentile(values,q):
    if not values:return None
    values=sorted(values)
    index=math.ceil(q*len(values))-1
    return round(values[max(0,index)],3)

def latency(rows,phase="warm",metric="up_to_visible_ms"):
    events=[r for r in rows if r.get("kind")=="key" and r.get("phase")==phase]
    # The cold result only uses the final ga 'a' event with required lexical
    # candidate, rather than first g partial row.
    if phase=="cold":events=[r for r in events if r.get("query")=="ga" and r.get("index")==1]
    nums=[float(r[metric]) for r in events if r.get("state")=="new-visible" and metric in r]
    return {"events":len(events),"measured":len(nums),
            "unobservable":len(events)-len(nums),"p50_ms":percentile(nums,.50),
            "p95_ms":percentile(nums,.95),"p99_ms":percentile(nums,.99),
            "min_ms":round(min(nums),3) if nums else None,"max_ms":round(max(nums),3) if nums else None}

def memory(directory):
    result={}
    for f in sorted(directory.glob("compact-mem-*.txt")):
        text=f.read_text(errors="replace")
        pss=[int(v) for v in re.findall(r"(?m)^\s*TOTAL PSS:\s*(\d+)",text)]
        rss=[int(v) for v in re.findall(r"TOTAL RSS:\s*(\d+)",text)]
        swap=[int(v) for v in re.findall(r"TOTAL SWAP PSS:\s*(\d+)",text)]
        if not re.search(r"(?m)^\*\* MEMINFO in pid \d+ \[biz\.tujia\.ime\] \*\*",text):
            raise RuntimeError("missing actual IME process in "+str(f))
        if not pss or not rss or not swap:raise RuntimeError("incomplete memory sample "+str(f))
        p=sum(pss);r=sum(rss);sw=sum(swap)
        if p<=0 or r<=0:raise RuntimeError("nonpositive actual IME memory sample "+str(f))
        result[f.stem.removeprefix("compact-mem-")]={"pss_kib":p,"rss_kib":r,"swap_pss_kib":sw,
                                                     "pss_plus_swap_kib":p+sw,
                                                     "report":str(f.relative_to(OUT))}
    return result

def med(values):return statistics.median(values) if values else None
def summary(valid):
    result={"lane_order":["control","candidate","candidate","control"],"lanes":[],"candidate_order_comparison":[],
            "aggregate":{},"gates":{}}
    by={}
    for variant in ("control","candidate"):
        by[variant]={"rows":[],"memory":[]}
    reference=None;order_equal=True
    expected_queries={
       "han":["ga","ma","guo","bizika","bangricai","hxif","marmardiexhxif","jiexie","shi","zhong","zzzy"],
       "ye":["ga","gaf","jiexie","woxdanx","mangmang","ngafyer","pifpav","bizika"],
       "marked":["ma","ga","jiexie","bizika","ngaf","wodan","mangmang","aix"],
       "cold-han":["ga"],
    }
    expected_keys={(mode,q,0) for mode,queries in expected_queries.items() for q in queries}
    all_expected=True
    warm_by_seq={}
    for lane in valid:
        d=OUT/lane["label"];rows=read_jsonl(d/"compact-ui.jsonl");mem=memory(d)
        snapshots=[{"mode":r["mode"],"query":r["query"],"page":r["page"],"cards":r["cards"]} for r in rows if r.get("kind")=="snapshot"]
        mapkey=lambda r:(r["mode"],r["query"],r["page"])
        current={mapkey(r):r["cards"] for r in snapshots}
        all_expected &= expected_keys.issubset(current) and {k for k in current if k[2]==0}==expected_keys
        warm_by_seq[lane["seq"]]=[r for r in rows if r.get("kind")=="key" and r.get("phase")=="warm"]
        if len(current)!=len(snapshots):raise RuntimeError("duplicate final query snapshot keys")
        if reference is None:reference=current
        mismatch=[]
        for key in sorted(set(reference)|set(current)):
            if reference.get(key)!=current.get(key):
                mismatch.append({"query":list(key),"reference":reference.get(key),"actual":current.get(key)})
        order_equal &= not mismatch
        result["candidate_order_comparison"].append({"lane":lane["label"],"snapshots":len(snapshots),
              "matches_reference":not mismatch,"mismatch_count":len(mismatch),"mismatches":mismatch})
        save_json(d/"ordered-candidates.json",snapshots)
        lane_summary={"case":lane,"warm_key_up":latency(rows),"warm_key_down":latency(rows,metric="down_to_visible_ms"),
                      "cold_final_key":latency(rows,"cold"),"memory":mem}
        result["lanes"].append(lane_summary)
        by[lane["variant"]]["rows"]+=rows
        by[lane["variant"]]["memory"].append(mem)
    for variant,group in by.items():
        rows=group["rows"]; mems=group["memory"]
        stats={"open_to_ga_ms":[r["ms"] for r in rows if r.get("kind")=="coldStart"],"warm_key_up":latency(rows),"warm_key_down":latency(rows,metric="down_to_visible_ms"),
               "cold_final_key":latency(rows,"cold"),"memory":{}}
        for prefix in ("cold-active","warm-active-","warm-hidden-"):
            samples=[v for m in mems for k,v in m.items() if k.startswith(prefix)]
            stats["memory"][prefix]={"samples":len(samples)}
            for metric in ("pss_kib","rss_kib","swap_pss_kib","pss_plus_swap_kib"):
                stats["memory"][prefix][metric+"_median"]=med([v[metric] for v in samples])
        result["aggregate"][variant]=stats
    c=result["aggregate"]["control"];n=result["aggregate"]["candidate"]
    result["gates"]["four_complete_lanes"]=len(valid)==4
    result["gates"]["all_28_expected_base_snapshots"]=all_expected and len(valid)==4
    result["gates"]["ordered_ui_candidates_equal_every_lane"]=order_equal and len(valid)==4
    # Explicitly pair each real key occurrence in the two neighboring AB/BA
    # lanes. Repeated ga events remain distinct by position, not dict key.
    matched=[];pair_reports=[];sequence_equal=True;event_total=0
    identity=lambda r:(r["mode"],r["query"],r["index"],r["draft"])
    for control_seq,candidate_seq in ((1,2),(4,3)):
        a=warm_by_seq.get(control_seq,[]);b=warm_by_seq.get(candidate_seq,[])
        same=[identity(r) for r in a]==[identity(r) for r in b] and bool(a)
        sequence_equal &= same
        event_total+=len(a)
        pairs=[]
        if same:
            for occurrence,(left,right) in enumerate(zip(a,b)):
                if left.get("state")=="new-visible" and right.get("state")=="new-visible":
                    item={"control_seq":control_seq,"candidate_seq":candidate_seq,"occurrence":occurrence,
                          "mode":left["mode"],"query":left["query"],"index":left["index"],
                          "control_ms":left["up_to_visible_ms"],"candidate_ms":right["up_to_visible_ms"]}
                    item["delta_ms"]=item["candidate_ms"]-item["control_ms"]
                    pairs.append(item)
        matched.extend(pairs)
        pair_reports.append({"control_lane":control_seq,"candidate_lane":candidate_seq,
          "event_sequence_equal":same,"events_control":len(a),"events_candidate":len(b),
          "matched_visible":len(pairs),
          "control_p50_ms":percentile([x["control_ms"] for x in pairs],.50),
          "candidate_p50_ms":percentile([x["candidate_ms"] for x in pairs],.50)})
    result["paired_rounds"]=pair_reports
    save_json(OUT/"paired-key-events.json",matched)
    result["gates"]["identical_warm_event_sequence"]=sequence_equal and len(valid)==4
    result["gates"]["adequate_matched_visible_samples"]=len(matched)>=100 and len(matched)/max(1,event_total)>=.60
    result["paired_sample_coverage"]={"matched_visible":len(matched),"total_paired_keys":event_total,
                                       "fraction":len(matched)/max(1,event_total)}
    delta={}
    for quant,q,absolute,relative in (("p50_ms",.5,5,1.10),("p95_ms",.95,10,1.15),("p99_ms",.99,20,1.20)):
        old=percentile([x["control_ms"] for x in matched],q)
        new=percentile([x["candidate_ms"] for x in matched],q)
        delta[quant]={"control":old,"candidate":new,"delta_ms":new-old if old is not None and new is not None else None,
                      "individual_paired_delta_percentile_ms":percentile([x["delta_ms"] for x in matched],q),
                      "allowed_increase_ms":max(absolute,old*(relative-1)) if old is not None else None}
        result["gates"]["no_material_paired_warm_regression_"+quant]=old is not None and new is not None and new<=max(old+absolute,old*relative)
    result["paired_warm_latency_deltas"]=delta
    old=c["memory"]["warm-active-"]["pss_plus_swap_kib_median"]
    new=n["memory"]["warm-active-"]["pss_plus_swap_kib_median"]
    result["active_pss_plus_swap_delta_kib"]=new-old if old is not None and new is not None else None
    result["active_pss_plus_swap_delta_percent"]=100*(new-old)/old if old and new is not None else None
    memory_deltas={}
    for phase in ("warm-active-","warm-hidden-"):
        memory_deltas[phase]={}
        for metric in ("pss_kib","pss_plus_swap_kib","rss_kib","swap_pss_kib"):
            old=c["memory"][phase][metric+"_median"]
            new=n["memory"][phase][metric+"_median"]
            memory_deltas[phase][metric]={"control":old,"candidate":new,
                "delta_kib":new-old if old is not None and new is not None else None,
                "delta_percent":100*(new-old)/old if old and new is not None else None}
            if metric in ("pss_kib","pss_plus_swap_kib"):
                result["gates"]["at_least_10pct_reduction_"+phase+metric]=old is not None and new is not None and new<=old*.90
    result["memory_deltas"]=memory_deltas
    result["gates"]["both_cold_final_keys_measured_per_variant"]=all(
        x["cold_final_key"]["measured"]==2 for x in (c,n))
    cold_old=c["cold_final_key"]["p95_ms"];cold_new=n["cold_final_key"]["p95_ms"]
    result["cold_final_key_p95_delta_ms"]=cold_new-cold_old if cold_old is not None and cold_new is not None else None
    result["gates"]["no_gross_cold_final_key_regression"]=cold_old is not None and cold_new is not None and cold_new<=max(cold_old+1500,cold_old*1.5)
    result["gates"]["all_memory_samples_present"]=all(
        x["memory"]["warm-active-"]["samples"]==6 and x["memory"]["warm-hidden-"]["samples"]==6
        and x["memory"]["cold-active"]["samples"]==2 for x in (c,n))
    return result

if "1" not in (sh("getprop","ro.kernel.qemu"),sh("getprop","ro.boot.qemu")):
    raise SystemExit("Disposable emulator required; refusing to erase real device app.")
if installed(PKG) or installed(FIXTURE):raise SystemExit("Disposable emulator must start with tested app absent")
api=int(sh("getprop","ro.build.version.sdk"))
if api!=35:raise SystemExit("This matched experiment pins Android API35")
original_ime=get("secure","default_input_method")
if not original_ime or original_ime=="null":raise SystemExit("Original IME missing")
setting_keys={"global":["window_animation_scale","transition_animation_scale","animator_duration_scale",
                        "airplane_mode_on","wifi_on","mobile_data"],"system":["font_scale","accelerometer_rotation","user_rotation"],"secure":["show_ime_with_hard_keyboard"]}
original={key:get(section,key) for section,keys in setting_keys.items() for key in keys}
wm={key:sh("wm",key) for key in ("size","density")}
save_json(OUT/"device.json",{"serial":adb("get-serialno"),"fingerprint":sh("getprop","ro.build.fingerprint"),"api":api,
   "abi":sh("getprop","ro.product.cpu.abi"),"display":wm,"prior_settings":original,
   "apk_sha256":{"control":sha(args.control),"candidate":sha(args.candidate),"fixture":sha(args.fixture)}})
valid=[];result={}
try:
    for key in ("window_animation_scale","transition_animation_scale","animator_duration_scale"):
        put("global",key,"0")
        assert float(get("global",key))==0
    put("system","font_scale","1.0");put("system","accelerometer_rotation","0");put("system","user_rotation","0")
    put("secure","show_ime_with_hard_keyboard","1")
    wait_for(lambda:float(get("system","font_scale"))==1,"100% system font")
    sh("input","keyevent","KEYCODE_WAKEUP");sh("wm","dismiss-keyguard",check=False)
    verify_offline()
    install(args.fixture)
    sequence=[("control",args.control),("candidate",args.candidate),("candidate",args.candidate),("control",args.control)]
    for seq,(variant,apk) in enumerate(sequence,1):
        install(apk)
        case=run_case(variant,seq,1)
        if case["infrastructure_binding_blocked"]:
            print("Pre-input IME binding failure, explicitly repeating fresh lane once",flush=True)
            case=run_case(variant,seq,2)
        if case["passed"]:valid.append(case)
        restore_ime();uninstall(PKG)
    result=summary(valid)
except Exception as error:
    infrastructure_error=repr(error)
    print("UI comparison infrastructure error:",infrastructure_error,file=sys.stderr,flush=True)
finally:
    restore_ime();uninstall(FIXTURE);uninstall(PKG)
    sh("cmd","connectivity","airplane-mode","enable" if original["airplane_mode_on"]=="1" else "disable",check=False)
    sh("cmd","wifi","set-wifi-enabled","enabled" if original["wifi_on"]=="1" else "disabled",check=False)
    if original["mobile_data"] in ("0","1"):sh("svc","data","enable" if original["mobile_data"]=="1" else "disable",check=False)
    for section,keys in setting_keys.items():
        for key in keys:
            if key not in ("airplane_mode_on","wifi_on","mobile_data"):put(section,key,original[key])
    for key in ("density","size"):
        match=re.search(r"Override (?:density|size):\s*(\S+)",wm[key],re.I)
        sh("wm",key,match.group(1) if match else "reset",check=False)
    result["cases"]=cases;result["infrastructure_error"]=infrastructure_error
    save_json(OUT/"comparison.json",result)
    print(json.dumps({k:v for k,v in result.items() if k not in ("lanes","candidate_order_comparison")},ensure_ascii=False,indent=2),flush=True)
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"],"a") as f:
            f.write("## Matched Android compact-index UI QA\n\n")
            for key,value in result.get("gates",{}).items():f.write(f"- {'PASS' if value else 'FAIL'}: {key}\n")
            f.write("\nComplete per-key latencies, ordered candidate snapshots and raw memory reports in artifact.\n")
sys.exit(1 if infrastructure_error or len(valid)!=4 or not all(result.get("gates",{}).values()) else 0)
