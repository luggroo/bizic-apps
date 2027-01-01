from pathlib import Path
import statistics,json,hashlib
d=Path(__file__).resolve().parent
r=d/'results'
out={}
def pairs(tokens):return dict(zip(tokens[::2],map(float,tokens[1::2])))
def parse(path):
    result={}
    for line in path.read_text().splitlines():
        s=line.split()
        if not s:continue
        if s[0]=='startup':result['startup']=pairs(s[1:])
        elif s[0]=='mem':result['mem_'+s[1]]=dict((k,float(v)) for k,v in (t.split('=') for t in s[2:]))
        elif s[0]=='timing':result['timing_'+s[1]]=pairs(s[2:])
    return result
def med(rows):
    if not rows:return None
    return {section:{col:statistics.median([x[section][col] for x in rows]) for col in cols} for section,cols in rows[0].items()}
for flavor in ('typing','handwriting'):
    out[flavor]={}
    for variant in ('base','compact','extract'):
        data={}
        for mode in ('startup','perf','verify'):
            files=sorted(r.glob(f'{flavor}-{variant}-{mode}-*.log'))
            xs=[parse(f) for f in files]
            if len(xs):
                data[mode]={'runs':len(xs),'median':med(xs)}
                if mode=='startup':
                    data[mode]['raw_open_ms']=[round(x['startup']['open_us']/1000,3) for x in xs]
                    data[mode]['raw_first_ms']=[round(x['startup']['first_us']/1000,3) for x in xs]
        traces=sorted(r.glob(f'{flavor}-{variant}-verify-*.trace'))
        if traces:
            data['trace_sha256']=hashlib.sha256(traces[0].read_bytes()).hexdigest()
            data['trace_matches_base']=traces[0].read_bytes()==(r/f'{flavor}-base-verify-1.trace').read_bytes()
            data['trace_rows']=len(traces[0].read_bytes().splitlines())
        out[flavor][variant]=data
(d/'summary.json').write_text(json.dumps(out,indent=2)+'\n')
for f,v in out.items():
 print(f)
 for k,d in v.items():
    s=d.get('startup',{}).get('median',{});p=d.get('perf',{}).get('median',{})
    print(k,'startup count',d.get('startup',{}).get('runs'),'perf count',d.get('perf',{}).get('runs'),
       'open ms',round(s.get('startup',{}).get('open_us',0)/1000,3),
       'first ms',round(s.get('startup',{}).get('first_us',0)/1000,3),
       'ready RSS MiB',round(s.get('mem_ready',{}).get('Rss',0)/1024,2),
       'end RSS MiB',round(p.get('mem_end',{}).get('Rss',0)/1024,2),
       'end PSS MiB',round(p.get('mem_end',{}).get('Pss',0)/1024,2),
       'lookup p50/p95 µs',p.get('timing_lookup',{}).get('p50_us'),p.get('timing_lookup',{}).get('p95_us'),
       'all p50/p95 µs',p.get('timing_all',{}).get('p50_us'),p.get('timing_all',{}).get('p95_us'),
       'session p95 µs',p.get('timing_sess',{}).get('p95_us'))
