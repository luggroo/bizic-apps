#!/usr/bin/env python3
"""Optional postprocess: python3 heap_report.py OUT [libtujia_core.so].
Use a throwaway venv with Perfetto's Python API, or keep heap.pftrace to process later.
Each sampled allocation contributes to exactly one leaf stack, and to each of its
modules at most once for inclusive reporting. Never add inclusive rows together.
"""
import collections, json, re, subprocess, sys, traceback, shutil
from pathlib import Path
out=Path(sys.argv[1])
def save(name,obj): (out/name).write_text(json.dumps(obj,ensure_ascii=False,indent=1))
def smaps():
    path=out/'smaps.txt'
    if not path.exists():return
    groups=collections.defaultdict(collections.Counter)
    current=None
    for line in path.read_text(errors='replace').splitlines():
        m=re.match(r'^[0-9a-f]+-[0-9a-f]+\s+\S+\s+\S+\s+\S+\s+\d+\s*(.*)',line)
        if m:
            name=m[1] or '(anonymous)'
            if 'scudo' in name:name='[scudo]'
            if 'dalvik' in name:name='[dalvik]'
            current=groups[name]
            continue
        m=re.match(r'^(Rss|Pss|Private_Dirty|Private_Clean|SwapPss):\s+(\d+)',line)
        if m and current is not None:current[m[1]]+=int(m[2])
    save('smaps-kib.json',dict(sorted(groups.items(),key=lambda x:-x[1]['Pss'])))
def main():
    smaps()
    trace=out/'heap.pftrace'
    if not trace.exists() or trace.stat().st_size<16:return
    from perfetto.trace_processor import TraceProcessor
    with TraceProcessor(trace=str(trace)) as tp:
        def q(sql):return [vars(row) for row in tp.query(sql)]
        procs=q('''select a.upid, p.pid, p.name, a.heap_name,count(*) as rows,
         sum(a.size) as net, sum(case when a.size>0 then a.size else 0 end) as allocated,
         min(a.ts) as first_ns,max(a.ts) as last_ns
         from heap_profile_allocation a left join process p using(upid)
         group by a.upid,p.pid,p.name,a.heap_name''')
        save('heap-processes.json',procs)
        save('heap-stats.json',q("select name,idx,value from stats where value!=0 and (name like '%heapprofd%' or name like '%loss%' or name like '%discard%' or name like '%overrun%')"))
        if not procs:return
        frames={r['id']:r for r in q('''select f.id as id, f.name as fn, f.rel_pc as pc, m.name as lib, m.build_id as build_id
        from stack_profile_frame f left join stack_profile_mapping m on f.mapping=m.id''')}
        sites={r['id']:(r['frame_id'],r['parent_id']) for r in q('select id,frame_id,parent_id from stack_profile_callsite')}
        # Preserve native relative PCs/build IDs for later offline symbol resolution.
        save('frames.json',list(frames.values()))
        save('sites.json',sites)
        if len(sys.argv)>2 and Path(sys.argv[2]).is_file():
            addr=shutil.which('llvm-addr2line') or shutil.which('addr2line')
            pcs=[r for r in frames.values() if 'libtujia_core.so' in (r['lib'] or '') and r['pc'] is not None]
            if addr and pcs:
                try:
                    raw=subprocess.run([addr,'-C','-f','-e',sys.argv[2]],input=''.join(hex(x['pc'])+'\n' for x in pcs),text=True,capture_output=True,timeout=15).stdout.splitlines()
                    for r,fn,loc in zip(pcs,raw[::2],raw[1::2]):
                        if fn!='??':r['fn']=fn+' '+loc
                except Exception:pass
        for proc in procs:
            u=int(proc['upid'])
            per=q(f'''select ts, sum(size) as delta, sum(case when size>0 then size else 0 end) as allocated
                 from heap_profile_allocation where upid={u} group by ts order by ts''')
            live=0
            for r in per:live+=r['delta'];r['live']=live
            agg=q(f'''select callsite_id as site, sum(size) as net,
               sum(case when size>0 then size else 0 end) as allocated
               from heap_profile_allocation where upid={u} group by callsite_id''')
            save(f'raw-{u}.json',agg)
            modules=collections.defaultdict(collections.Counter)
            def stack(i):
                seen=set()
                while i in sites and i not in seen:
                    seen.add(i)
                    fid,i=sites[i]
                    r=frames.get(fid,{})
                    yield (r.get('lib') or '?').split('/')[-1], r.get('fn') or hex(r.get('pc') or 0)
            for r in agg:
                chain=list(stack(r['site']))
                for lib in {x[0] for x in chain}:
                    for k in ['net','allocated']:modules[lib][k]+=r[k]
                r['stack']=['%s!%s'%x for x in chain[:60]]
            pick=lambda col:sorted(agg,key=lambda a:-a[col])[:80]
            save(f'alloc-{u}.json',{'process':proc,'snapshots':per,'inclusive_not_additive':dict(sorted(modules.items(),key=lambda x:-x[1]['net'])),'live_top':pick('net'),'traffic_top':pick('allocated')})
if __name__=='__main__':
    try:main()
    except Exception:
        (out/'heap-report-error.log').write_text(traceback.format_exc())
