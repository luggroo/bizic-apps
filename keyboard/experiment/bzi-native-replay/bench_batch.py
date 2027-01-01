from run import run
import time
from pathlib import Path
d=Path(__file__).resolve().parent
jobs=[(f,v) for f in ('typing','handwriting') for v in ('base','compact','extract')]
for i in range(9):
    for f,v in (jobs if i%2==0 else jobs[::-1]):
        run(f,v,'startup',f'{i+1:02d}')
print('startup 9 rounds done',flush=True)
for i in range(3):
    for f,v in (jobs if i%2==0 else jobs[::-1]):
        log,_=run(f,v,'perf',f'{i+1:02d}')
        entries=[l for l in log.read_text().splitlines() if l.startswith(('startup ','timing all','mem ready','mem end'))]
        print(f,v,'round',i+1,*entries,sep='\n',flush=True)
