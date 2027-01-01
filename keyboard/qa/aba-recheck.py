"""One offline emulator per lane. Uninstall between runs. Do not retry an observed result."""
from pathlib import Path
import os
src=Path("qa/compact-prefix-ui.py").read_text()
src=src[:src.index('    sequence=[("control"')] + '''
    seqs={"full1":"AB","full2":"BA","n1":"ABAB","n2":"BABA","f140":"AB","f200":"BA","index1":"AIAI","index2":"IBIB"}
    options={"A":("control",args.control),"B":("candidate",args.candidate),"I":("index",args.control.with_name("index.apk"))}
    log(OUT/"boot-id.txt","shell","cat","/proc/sys/kernel/random/boot_id")
    adb("logcat","-G","8M",check=False)
    image={p.stem:p.read_text().split()[0]for p in args.control.parent.glob("*.sha256")}
    assert len(image)==3 and len(set(image.values()))==1,image
    save_json(OUT/"image.json",image)
    for seq,code in enumerate(seqs[lane],1):
        variant,apk=options[code]
        install(apk)
        case=run_case(variant,seq,1)
        if case["infrastructure_binding_blocked"]:
            case=run_case(variant,seq,2)
        if case["passed"]:valid.append(case)
        restore_ime();uninstall(PKG)
    result={"lane":lane,"seq":seqs[lane],"font_scale":float(scale),"index_sha":sha(options["I"][1])}
''' +src[src.index('except Exception as error:\n    infrastructure_error='):]
src=src[:src.index('    if os.getenv("GITHUB_STEP_SUMMARY")')]+'''
sys.exit(1 if infrastructure_error or len(valid)!=len(seqs[lane]) else 0)
'''
def change(x,y):
 global src
 assert src.count(x)==1,x
 src=src.replace(x,y)
change('    sh("ime","enable",IME);sh("ime","set",IME)', '''    # During reinstallation PackageManager can deliver a late reset to the stock
    # IME. Only retry this setup operation, never a key or measured interaction.
    for _ in range(5):
        sh("ime","enable",IME)
        sh("ime","set",IME)
        time.sleep(1.0)
        if get("secure","default_input_method") in (IME,PKG+"/"+PKG+".TujiaIme"):break''')
change('    put("system","font_scale","1.0")','''    lane=os.environ["LANE"]
    scale={"f140":"1.4","f200":"2.0"}.get(lane,"1.0")
    put("system","font_scale",scale)''')
change('==1,"100% system font")','==float(scale),"desired font scale")\n    time.sleep(1.5)')
change('    log(directory/"logcat.txt","logcat","-d","-v","threadtime")','''    log(directory/"frames.log","logcat","-d","-v","threadtime","-s","BizicFrame:I")
    log(directory/"boot-id.txt","shell","cat","/proc/sys/kernel/random/boot_id")
    log(directory/"font.txt","shell","settings","get","system","font_scale")
    if rc or "outcome=PASS" not in raw:
        log(directory/"logcat.txt","logcat","-d","-t","500","-v","threadtime")''')
change('    start=time.monotonic()\n    with (directory/',"""    if lane.startswith("full"):cmd[-1:-1]=["-e","qaFull","true"]
    start=time.monotonic()
    with (directory/""")
exec(compile(src,"SameEmulatorQA.py","exec"))
