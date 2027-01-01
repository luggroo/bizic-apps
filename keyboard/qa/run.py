"""Use the existing disposable offline UI runner. One fresh process per AVD."""
from pathlib import Path
import sys,os
src=Path("qa/compact-prefix-ui.py").read_text()
pre=src[:src.index('    sequence=[("control"')]
post=src[src.index('except Exception as error:\n    infrastructure_error='):]
pre=pre.replace('    select()\ndef sha', '''    if os.environ['LANE']=='profile':
        subprocess.run(['python3','qa/heap.py','arm',PKG,str(OUT/'profile')],check=False)
    select()
def sha''')
pre=pre.replace('    adb("logcat","-c",check=False)', '''    if os.environ['LANE']=='third': sh("touch",REMOTE+"/skip-hand",check=False)
    adb("logcat","-c",check=False)''')
pre=pre.replace('    adb("logcat","-c",check=False)','    adb("logcat","-c",check=False)')
post=post[:post.index('    if os.getenv("GITHUB_STEP_SUMMARY")')]
post+='\nsys.exit(0 if len(valid)>0 and infrastructure_error is None else 1)\n'
body='''
    install(args.candidate)
    label=os.environ["LANE"]
    case=run_case(label,1,1)
    if case['infrastructure_binding_blocked'] and label!='profile':case=run_case(label,1,2)
    if case['passed']: valid.append(case)
    pid=sh("pidof",PKG,check=False).split()
    log(OUT/'final-memory.txt','shell','dumpsys','meminfo','--package',PKG)
    log(OUT/'audit.log','logcat','-d','-v','threadtime','-s','BizicAudit:I')
    if pid and label=='profile':
        subprocess.run(['python3','qa/heap.py','stop',pid[0],str(OUT/'profile')],check=False)
    if pid:
        for name in ('smaps','smaps_rollup','status'):
            log(OUT/(name+'.txt'),'exec-out','run-as',PKG,'cat','/proc/'+pid[0]+'/'+name)
        time.sleep(20)
        log(OUT/'idle20.txt','shell','dumpsys','meminfo','--package',PKG)
        for step in ('gc','handrelease','close','gc'):
            key=('gc2' if step=='gc' and (OUT/'gc.txt').exists() else step)
            print('teardown',step,sh('am','broadcast','--receiver-foreground','-a',PKG+'.QA_STEP','-p',PKG,'--es','stage',step,check=False))
            time.sleep(3 if step=='handrelease' else 1.3)
            log(OUT/(key+'.txt'),'shell','dumpsys','meminfo','--package',PKG)
    log(OUT/'audit.log','logcat','-d','-v','threadtime','-s','BizicAudit:I')
    for f in sorted(OUT.glob('**/compact-mem-*.txt')):
        native=next((l for l in f.read_text().splitlines() if 'Native Heap' in l),'')
        print(f.name,native)
'''
pre=pre.replace('    start=time.monotonic()\n    with (directory/', """    if os.environ['LANE'].startswith('display'):cmd[-1:-1]=["-e","qaDisplayOnly","true"]
    start=time.monotonic()
    with (directory/""")
assert "cmd[-1:-1]" in pre
exec(compile(pre+body+post,'AndroidApkStage.py','exec'))
