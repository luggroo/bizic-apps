"""One offline emulator per lane. Uninstall between runs. Do not retry an observed result."""
from pathlib import Path
import os
src=Path("qa/compact-prefix-ui.py").read_text()
src=src[:src.index('    sequence=[("control"')] + '''
    seqs={"orig-ab":"AB","orig-ba":"BA"}
    options={"A":("control",args.control),"B":("candidate",args.candidate)}
    log(OUT/"boot-id.txt","shell","cat","/proc/sys/kernel/random/boot_id")
    for seq,code in enumerate(seqs[lane],1):
        variant,apk=options[code]
        install(apk)
        case=run_case(variant,seq,1)
        if case["infrastructure_binding_blocked"]:
            case=run_case(variant,seq,2)
        if case["passed"]:valid.append(case)
        restore_ime();uninstall(PKG)
    result={"lane":lane,"seq":seqs[lane],"font_scale":float(scale)}
''' +src[src.index('except Exception as error:\n    infrastructure_error='):]
src=src[:src.index('    if os.getenv("GITHUB_STEP_SUMMARY")')]+'''
sys.exit(1 if infrastructure_error or len(valid)!=len(seqs[lane]) else 0)
'''
def change(x,y):
 global src
 assert src.count(x)==1,x
 src=src.replace(x,y)
change('    put("system","font_scale","1.0")','''    lane=os.environ["LANE"]
    scale={"f140":"1.4","f200":"2.0"}.get(lane,"1.0")
    put("system","font_scale",scale)''')
change('==1,"100% system font")','==float(scale),"desired font scale")\n    time.sleep(1.5)')
change('    log(directory/"logcat.txt","logcat","-d","-v","threadtime")','''    log(directory/"frames.log","logcat","-d","-v","threadtime","-s","BizicFrame:I")
    log(directory/"boot-id.txt","shell","cat","/proc/sys/kernel/random/boot_id")
    log(directory/"font.txt","shell","settings","get","system","font_scale")
    if rc or "outcome=PASS" not in raw:
        log(directory/"logcat.txt","logcat","-d","-t","500","-v","threadtime")''')
exec(compile(src,"SameEmulatorQA.py","exec"))
