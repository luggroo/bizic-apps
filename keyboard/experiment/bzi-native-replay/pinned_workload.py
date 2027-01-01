"""Exhaustive unique source spellings plus checked-in replay fixture prefixes."""
from pathlib import Path
import csv,collections,json,hashlib
d=Path(__file__).resolve().parent;root=d.parent/'pinned'/'keyboard'
variants=set(); counts=collections.Counter()
def good(k):return k and len(k)<120 and '\x00' not in k
for name in ['words','northern-words']:
 path=root/'shared'/'bundle'/'Assets'/(name+'.tsv')
 with path.open() as f:
  for r in csv.DictReader(f,delimiter='\t',fieldnames="id word key meaning recommended aliases variants frequency kind shortGloss plain diacritic hanUnits romanAliases presentation".split()):
   if r['id']=='id':continue
   counts[name+' rows']+=1
   if r['kind']!='tujia':continue
   counts[name+' tujia rows']+=1
   for field,style in [('word',0),('plain',0),('key',0),('diacritic',1)]:
    key=r[field]
    if good(key):variants.add((key,style))
ops=[]
def op(kind,key,h='',mode=0,style=0,flags=0,hand=0,caret=-1,ext=1,learn=0,extra=0):
    ops.append((kind,key,h,mode,style,flags,hand,caret,ext,learn,extra))
for key,style in sorted(variants):
 for mode in (0,1):op('lookup',key,mode=mode,style=style)
for line in (root/'experiment'/'diff'/'manual.tsv').read_text().splitlines():
 if line.startswith('#') or not line:continue
 schema,keys,*_=line.split('\t'); current=''
 for ch in keys:
  if ch=='<':current=current[:-1]
  else:current+=ch
  if schema=='bizic_ipa':op('sess',current,style=3,extra=0)
  else:
   op('lookup',current,style=int(schema!='bizic_ye'))
   op('sess',current,style=int(schema!='bizic_ye'),extra=0)
for line in (root/'tools'/'web-demo'/'session-cases.tsv').read_text().splitlines():
 form,key,*_=line.split('\t')
 for end in range(1,len(key)+1):
  op('sess',key[:end],style={'ye':0,'marked':1,'ipa':2,'directIpa':3}[form],extra=0)
for path in sorted((root/'tools'/'story-demo').glob('*.tsv')):
 lines=list(csv.DictReader(path.open(),delimiter='\t'))
 for row in lines:
  for field,style in [('plain',0),('ye',0),('diacritic',1)]:
   key=row.get(field)
   if key and good(key):
    op('lookup',key,style=style);op('lookup',key,mode=1,style=style)
for row in list(csv.DictReader((root/'qa'/'prediction-holdouts.tsv').open(),delimiter='\t')):
 ids=row['ids'].split()
 for end in range(1,len(ids)):op('nextWords','',h=' '.join(ids[:end]));op('nextWords','',h=' '.join(ids[:end]),mode=1)
path=d/'pinned-operations.tsv'
path.write_text(''.join('\t'.join([op,k.encode().hex(),h.encode().hex(),*map(str,v)])+'\n' for op,k,h,*v in ops),encoding='ascii')
print(json.dumps({'counts':counts,'unique_source_forms':len(variants),'operations':len(ops),'operation_counts':collections.Counter(x[0] for x in ops),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()},indent=2))
