import argparse, json, pathlib, subprocess, hashlib, os, sys
d=pathlib.Path(__file__).resolve().parent
def configuration(flavor,variant):
    f=d/flavor;m=json.loads((f/'manifest.json').read_text())
    if variant=='base':
        path=m['apk']; off=m['extent_offset'];n=m['extent_length']
    elif variant=='compact':
        path=d.parent/'compact'/('compact-hand.bzi' if flavor=='handwriting' else 'compact.bzi');off=0;n=path.stat().st_size
    elif variant=='extract':
        path=d.parent/'extract'/'host-results'/('lexicon-hand.bzi' if flavor=='handwriting' else 'lexicon.bzi');off=0;n=path.stat().st_size
        if hashlib.sha256(path.read_bytes()).hexdigest()!=m['image_sha256']:raise ValueError("extraction differs from original")
    elif variant=='copy':
        path=f/'lexicon.bzi';off=0;n=path.stat().st_size
    else:raise ValueError(variant)
    return [d/('probe-compact' if variant=='compact' else 'probe-base'), str(path),str(off),str(n),f/'operations.tsv',f/'ipa-completions.tsv',f/'handwriting-ipa.tsv']
def run(flavor,variant,mode,tag):
    a=configuration(flavor,variant);out=d/'results';out.mkdir(exist_ok=True)
    log=out/f'{flavor}-{variant}-{mode}-{tag}.log'
    trace=out/f'{flavor}-{variant}-{mode}-{tag}.trace'
    with log.open('w') as err,trace.open('w') as stdout:
        subprocess.run([str(a[0]),mode,*map(str,a[1:])],stdout=stdout,stderr=err,check=True)
    return log,trace
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('flavor',choices=['typing','handwriting']);p.add_argument('variant',choices=['base','compact','extract','copy']);p.add_argument('mode',choices=['verify','perf','startup']);p.add_argument('--tag',default='1');a=p.parse_args()
    log,trace=run(a.flavor,a.variant,a.mode,a.tag)
    print(log.read_text())
    if a.mode=='verify':print('trace_sha256',hashlib.sha256(trace.read_bytes()).hexdigest(),'rows',len(trace.read_bytes().splitlines()))
