"""Independent test vectors from released BIZICIDX v1, never from prototype."""
import argparse, json, hashlib, pathlib, zipfile, struct, random, collections
from pathlib import Path
class Reader:
    def __init__(self,b): self.b=memoryview(b); self.i=0
    def take(self,n):
        assert 0<=n<=len(self.b)-self.i
        s=self.b[self.i:self.i+n]; self.i+=n; return s
    def num(self):
        n=s=0
        while True:
            v=self.take(1)[0]; n|=(v&127)<<s
            if v<128: return n
            s+=7; assert s<=63
    def block(self): return self.take(self.num())
    def rows(self):
        n=self.num(); off=struct.unpack('<'+'I'*(n+1),self.take((n+1)*4)); a=self.take(off[-1])
        return (a[lo:hi] for lo,hi in zip(off,off[1:]))
    def index(self):
        w=self.take(1)[0]; assert w in (2,4)
        return [bytes(Reader(row).block()).decode('utf8','strict') for row in self.rows()]

def parse(raw):
    r=Reader(raw); assert bytes(r.take(9))==b'BIZICIDX\x01'; pool=r.block(); r=Reader(r.block())
    for _ in range(6):r.num()
    entries=[]
    for row in r.rows():
        q=Reader(row); q.num(); fields=[]
        for _ in range(7): fields.append(bytes(Reader(pool[q.num():]).block()).decode('utf8','strict'))
        entries.append(fields)
    next(r.rows(),None)  # Chinese words
    idx={}
    for name in ['spellings','markedWords','shortKeys','hanWords','aliases','syllables','markedSyllables','handExtensions','chineseKeys','spellingPrefixes','markedPrefixes']:
        idx[name]=r.index()
    for name in ['nasalWords','markedNasalWords','yeTones','nasalShortKeys','nasalSyllables','markedNasalSyllables','nasalChinese']:
        r.rows(); idx[name+'.exact']=r.index(); idx[name+'.prefixes']=r.index()
    return entries,idx

def gen(raw, ipa, out):
    rng=random.Random(20270101)
    entries,idx=parse(raw)
    def usable(s):return bool(s) and len(s)<120 and not any(c in s for c in '\0\t\r\n')
    def sample(seq,n):
        seq=sorted(set(x for x in seq if usable(x)))
        return rng.sample(seq,min(n,len(seq)))
    operations=[]
    def q(op,s='',h='',m=0,style=0,flags=0,hand=0,caret=-1,extensions=1,learn=0,extra=0):
        operations.append((op,s,h,m,style,flags,hand,caret,extensions,learn,extra))
    explicit=['','ga','gaf','gar','ngaf','ŋa³⁵','ngafyergaf','mav','gaf-bo-la-ma','gafzzmo','gaf-lu','gaf-ta','gaf-duohu','gaf-da','gaf-ji-liao','ngaf-','gaf-mo-ma','gaf-niexi','chi-zo','gar-hu','gongxrenr','seliao','se-liao','gahu','chidongxi','chifan-lie','maiyu-lie','mairoulie','chitang','mairou','chirou','bav','bav-lie','gaf-mo','enrgeir','banri','banriǒ','ga\u0301xx','ga\u0301','ba\u0301nri\u0304ca\u0304i','n\u0300ga','a\u0301','ma²','ng','tsh','zh','木','吃','阿安','前˻阿安˼','波立','𠀀','xxqa','z','~','zzzzzz','１２３','👋','na35','a'*525]
    a=list(explicit)+list('abcdefghijklmnopqrstuvwxyz')
    realkeys=[]
    for name,n in [('spellings',1100),('markedWords',700),('shortKeys',500),('syllables',600),('markedSyllables',350),('nasalWords.exact',450),('markedNasalWords.exact',350),('yeTones.exact',350),('nasalShortKeys.exact',300),('nasalSyllables.exact',250),('markedNasalSyllables.exact',250),('spellingPrefixes',200),('markedPrefixes',200)]:
        realkeys+=sample(idx[name],n)
    realkeys=list(dict.fromkeys(realkeys))
    # Include intermediate keypresses/prefixes independent of stored prefix tables.
    for key in sample(realkeys,900):
        if len(key)>1: a.append(key[:rng.randrange(1,len(key))])
    a=list(dict.fromkeys(a+realkeys))
    for key in a:
        for mode,style in ((0,0),(0,1),(1,0),(1,1)):
            q('lookup',key,m=mode,style=style)
    # Handwriting is also a tji_lookup mode.
    for key in sample(idx['hanWords']+idx['handExtensions'],300):
        q('lookup',key,m=2,style=0); q('lookup',key,m=2,style=1)
    rev=sample(idx['aliases']+idx['chineseKeys']+idx['nasalChinese.exact'],1600)+['qihuan','cihuan','chi','chitang','mairou','maiyu','chifan','chirou','chidongxi','zhuangjia','gongshang','ren','吃肉','吃饭','喝水','𠀀前吃肉','前吃','前˻阿安˼','波立','中国','川渝']
    for i,key in enumerate(dict.fromkeys(rev)):
        # Every key: Mandarin default and all-optional variants. Rotate each
        # bit and Southwest+exclude-Mandarin, with actual ID history.
        for flags in (0, 1<<(i%11), 0x1ff, 0x600):
            q('reverse',key,['','w1585','w1585 w2548'][i%3],m=i%2,style=(i//2)%2,flags=flags)
    handwritten=sample(idx['hanWords']+idx['handExtensions'],550)+['前吃','阿安','前˻阿安˼','前˻阿','𠀀波立','𠀀前吃肉','前吃肉','波立','𠀀','木']
    for i,key in enumerate(dict.fromkeys(handwritten)):
        q('reverse',key,'w1585 w2548',m=i%2,style=(i//2)%2,flags=[0,0x600,0x1ff][i%3],hand=1)
        q('handSuggestions',key,m=i%2,style=(i//2)%2)
        q('handWords',key,m=i%2,style=(i//2)%2,extensions=0)
        q('handWordsExt',key,m=i%2,style=(i//2)%2)
        q('nextGlyph',key)
        q('scoreHand',key)
        q('handRead',key,style=i%2)
    ids=sample([e[0] for e in entries],500)+['w1585','w2548','w684','w685','w1459','w2059','w1411','w1585 w2548']
    for i,id in enumerate(ids):
        h=id if i%2 else id+' w684'
        q('nextWords',h=h,m=i%2,style=(i//2)%2)
        k=a[rng.randrange(len(a))]
        q('completion',k,h,m=i%2,style=(i//2)%2)
    for i,key in enumerate(sample(idx['syllables'],350)+['<s>','kar','gaf','bav','ngaf','']):
        for mode in (0,1):
            q('nextSyllables',key,m=mode,style=i%2)
    for i,k in enumerate(sample(a,450)):
        q('space',k,m=0,style=i%2)
    # Full C session JSON includes ordered identity, source, editor ranges,
    # ranking, morphology, tones, learning and verb-host metadata.
    for i,key in enumerate(list(dict.fromkeys(explicit+sample(a,500)))):
        q('sess',key,['','w1585','w1585 w2548'][i%3],m=i%2,style=i%4,flags=[0,0x600,0x1ff][i%3],extra=i%3)
    for i,key in enumerate(sample(rev,220)):
        q('sess',key,'w1585 w2548',m=i%2,style=(i//2)%4,flags=[0,0x600,0x1ff][i%3],extra=2)
    for i,key in enumerate(sample(handwritten,200)):
        q('sess',key,m=i%2,style=(i//2)%4,caret=-1,extensions=i%2,extra=3)
        q('sess',key,extra=8)
    for i,key in enumerate(['a²¹dʑe⁵⁵','ma²','ŋa³⁵','kha~35','kʰã³⁵','a²¹','n','ng','ŋ','ga']):
        q('sess',key,style=2,flags=0,extra=7,m=0,extensions=1)
    for k,caret in [('𠀀前吃肉后',5),('ga\u0301xx',3),('ga\u0301xx',2),('𠀀后',1),('𠀀后',4),('前吃',2)]:
        q('sess',k,m=0,style=1,hand=1,caret=caret,extra=2)
    # malformed UTF-8 validated in native code separately in harness
    counts=collections.Counter(x[0] for x in operations)
    def esc(s):return s.encode('utf-8').hex()
    path=out/'operations.tsv'
    path.write_text(''.join('\t'.join([op,esc(s),esc(h),*map(str,row)])+'\n' for op,s,h,*row in operations),encoding='ascii')
    (out/'ipa-completions.tsv').write_bytes(ipa)
    return {'entries':len(entries),'indexes':{k:len(v) for k,v in idx.items()},'lookup_unique':len(a),'operations':len(operations),'operation_counts':counts,'workload_sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
def main():
    cli=argparse.ArgumentParser();cli.add_argument('apk',type=Path);cli.add_argument('out',type=Path);args=cli.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(args.apk) as z:
        i=z.getinfo('assets/lexicon.bzi'); assert i.compress_type==0
        raw=z.read(i); ipa=z.read('assets/ipa-completions.tsv')
        hand=z.read('assets/handwriting-ipa.tsv')
    with args.apk.open('rb') as f:
        f.seek(i.header_offset); head=struct.unpack('<4s5H3I2H',f.read(30)); assert head[0]==b'PK\x03\x04'; offset=i.header_offset+30+head[-2]+head[-1]
    (args.out/'lexicon.bzi').write_bytes(raw)
    (args.out/'handwriting-ipa.tsv').write_bytes(hand)
    report=gen(raw,ipa,args.out)
    report.update(apk=str(args.apk),extent_offset=offset,extent_length=len(raw),image_sha256=hashlib.sha256(raw).hexdigest())
    (args.out/'manifest.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))
if __name__=='__main__':main()
