#!/usr/bin/env bash
set -euo pipefail
mkdir -p build/{fixtures,updates}
cp qa/HybridProbe.java app/src/online/java/biz/tujia/ime/
sed -i '/<\/manifest>/i\    <instrumentation android:name="biz.tujia.ime.HybridProbe" android:targetPackage="biz.tujia.ime.online.keyboard.handwriting" />' app/src/online/AndroidManifest.xml
./gradlew --no-daemon -PkeyboardOnly=true -PautoUpdate=true :app:assembleHandwritingDebug
cp app/build/outputs/apk/handwriting/debug/app-handwriting-debug.apk build/test.apk
python3 - <<'PY'
import sys, json, zipfile,io,hashlib
from pathlib import Path
sys.path.insert(0,'tools')
import content_archive as c,content_delta
d=Path('build/fixtures')
v=int(json.loads(Path('../dictionary.lock.json').read_bytes())['contentRevision'])
data=c.inputs(False)
with zipfile.ZipFile('build/test.apk') as z:
    assert z.getinfo('assets/lexicon.bzi').compress_type==0
    assert 'lib/x86_64/libbizic_builder.so' in z.namelist()
    with zipfile.ZipFile(io.BytesIO(z.read('assets/content-v1.zip'))) as raw:
        assert 'words.tsv' not in raw.namelist() and 'northern-words.tsv' not in raw.namelist()
        assert 'handwriting-ipa.tsv' in raw.namelist()
(d/'full.zip').write_bytes(c.package(data,v+1)[c.ARCHIVE])
rows=data['words.tsv'].decode().splitlines(keepends=True)
for i,row in enumerate(rows):
    if row.startswith("w684\tgaf\t"):
        fields=row.split('\t')
        fields[3]+="QA-CORRECTION"
        rows[i]='\t'.join(fields)
        break
else: raise ValueError('gaf fixture')
data['words.tsv']=''.join(rows).encode()
b=c.package(data,v+2)[c.ARCHIVE]
(d/'next.zip').write_bytes(b)
(d/'length').write_text(str(len(b))+'\n')
content_delta.build(d/'full.zip',d/'next.zip')
(d/'next.zip').unlink()
with zipfile.ZipFile(d/'bad.zip','w') as z:z.writestr('version',str(v+3))
Path('build/updates/expected').write_text(hashlib.sha256(b).hexdigest())
PY
