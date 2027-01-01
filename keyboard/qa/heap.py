#!/usr/bin/env python3
"""Optional API 35 debug-IME profiling. Run outside the timed comparisons.
heap.py arm biz.tujia.ime OUT   # before launching IME, or start PID OUT for runtime attach
heap.py stop PID OUT            # before killing the IME, same OUT; snapshot PID OUT for dumps only
Only profiles the selected debug IME. Any unavailability is recorded, never fails the suite.
"""
import json,os,re,secrets,shlex,subprocess,sys,time,traceback
from pathlib import Path

PACKAGE="biz.tujia.ime"
ADB=shlex.split(os.environ.get('ADB','adb'))
def note(*xs):
    with (out/'probe.log').open('a') as f: print(round(time.time(),3),*xs,file=f)
def cmd(*args,timeout=8,data=None):
    try:
        r=subprocess.run([*ADB,*args],input=data,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=timeout)
        msg=r.stdout.decode('utf-8','replace')
        err=r.stderr.decode('utf-8','replace')
        note('adb',args,'rc',r.returncode,err[:350],msg[:150] if r.returncode else '')
        return msg if not r.returncode else ''
    except Exception as e: note('optional error',str(e));return ''
def shell(*args,**kw):
    return cmd('shell',*args,**kw)
def save(name,txt):
    (out/name).write_text(txt)
def pids():
    return [s for s in shell('pidof',PACKAGE).split() if s.isdecimal()]
def profile(target):
    startup=target==PACKAGE
    if not startup and target not in pids():
        note('skipped: no such IME PID',target);return
    tag='bizic-heap-'+secrets.token_hex(5)
    path='/data/misc/perfetto-traces/'+tag+'.pftrace'
    spec='process_cmdline: "'+PACKAGE+'"' if startup else 'pid: '+target
    ms=min(600000,max(5000,int(os.environ.get('HEAP_MS','180000'))))
    cfg=f"""buffers {{ size_kb: 32768 fill_policy: DISCARD }}
duration_ms: {ms}
data_sources {{ config {{
  name: "android.heapprofd"
  heapprofd_config {{
    {spec}
    sampling_interval_bytes: 65536
    shmem_size_bytes: 33554432
    block_client: true
    continuous_dump_config {{ dump_interval_ms: 3200 }}
  }}
}} }}
data_sources {{ config {{ name: "linux.process_stats" process_stats_config {{ scan_all_processes_on_start: false }} }} }}
"""
    save('heap.pbtxt',cfg)
    save('existing-pids.txt',' '.join(pids()))
    state=dict(target=target,path=path,duration_ms=ms)
    save('profile.json',json.dumps(state))
    raw=shell('perfetto','--background','--txt','-c','-','-o',path,data=cfg.encode(),timeout=12)
    save('start.txt',raw)
    pid=re.search(r'(?m)^\s*(\d+)\s*$',raw)
    if pid:state['recorder']=pid.group(1)
    time.sleep(1.1)
    state['boot_before']=shell('cat','/proc/uptime').strip()
    save('profile.json',json.dumps(state,indent=2))
    note('profile',state)
def pull(path,name):
    dest=out/name
    cmd('pull',path,str(dest),timeout=18)
    size=dest.stat().st_size if dest.is_file() else 0
    note('pulled',name,size)
    if size: shell('rm','-f',path)
    return size
def stop():
    f=out/'profile.json'
    if not f.is_file(): note('no session metadata');return
    state=json.loads(f.read_text());path=state['path']
    if not re.fullmatch('/data/misc/perfetto-traces/bizic-heap-[a-f0-9]{10}\\.pftrace',path):return
    recorder=state.get('recorder','')
    # Stop only our own CLI, never the traced app, heapprofd or another tracing job.
    if not recorder:
        for line in shell('ps','-A','-o','PID,ARGS').splitlines():
            parts=line.strip().split(None,1)
            if len(parts)==2 and parts[0].isdigit() and path in parts[1] and 'perfetto' in parts[1]:
                recorder=parts[0];break
    if recorder.isdecimal():
        name=shell('cat','/proc/'+recorder+'/cmdline').replace('\0',' ')
        if name.split() and name.split()[0].split('/')[-1]=='perfetto' and path in name.split():
            shell('kill','-INT',recorder)
            for _ in range(24):
                time.sleep(.35)
                if not shell('cat','/proc/'+recorder+'/comm').strip():break
        else:note('recorder already exited or identity not verified',name[:150])
    else:note('recorder not found, bounded duration remains',state)
    time.sleep(.7)
    pull(path,'heap.pftrace')
    log=shell('logcat','-d','-t','1000','-v','brief')
    save('heapprofd.txt','\n'.join(l for l in log.splitlines() if 'heapprofd' in l.lower() or 'perfetto' in l.lower())[-18000:])
def snap(pid):
    if pid not in pids():
        note('snapshot skipped, PID no longer matches package',pid);return
    save('pid.txt',pid+'\n')
    save('meminfo.txt',shell('dumpsys','meminfo',pid))
    save('boot.txt',shell('cat','/proc/uptime'))
    for name in ['smaps','smaps_rollup','maps','status']:
        src='/proc/'+pid+'/'+name
        txt=cmd('exec-out','run-as',PACKAGE,'cat',src)
        if len(txt)<100:txt=cmd('exec-out','cat',src)
        if len(txt)>100:save(name+'.txt',txt)
def dumps(pid):
    if pid not in pids():return
    for option,name in [('-m','malloc.xml'),('-n','native.txt')]:
        path='/data/local/tmp/bizic-heap-'+secrets.token_hex(5)
        res=shell('am','dumpheap',option,pid,path,timeout=12)
        save('dump'+option+'.log',res)
        if any(k in res.lower() for k in ('error','exception','unknown option')):continue
        pull(path,name)
def main():
    global out
    action,target,path=sys.argv[1:]
    out=Path(path)
    out.mkdir(exist_ok=True,parents=True)
    note('action',action,target)
    if action in ('start','arm'):profile(target)
    elif action in ('stop','snapshot'):
        current=pids()
        pid=target if target in current else current[0] if len(current)==1 else ''
        if pid:snap(pid)
        if action=='stop':stop()
        if pid:dumps(pid)
        note('finished',pid)
if __name__=='__main__':
    try:main()
    except Exception:
        try:note(traceback.format_exc())
        except Exception:print('Optional heap capture unavailable',file=sys.stderr)
