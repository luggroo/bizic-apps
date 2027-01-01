import hashlib,json,pathlib,sys,zipfile
apk,mode,channel=sys.argv[1:]
p=pathlib.Path(apk)
with zipfile.ZipFile(p) as z:
    i=z.getinfo("assets/lexicon.bzi")
    with z.open(i) as f: digest=hashlib.file_digest(f,"sha256").hexdigest()
    with z.open(i) as f: magic=f.read(9).hex()
    result=dict(mode=mode,channel=channel,apk_bytes=p.stat().st_size,bzi_bytes=i.file_size,bzi_apk_bytes=i.compress_size,bzi_compression=i.compress_type,bzi_sha256=digest,bzi_magic=magic)
    assert i.compress_type == (zipfile.ZIP_DEFLATED if mode=="extract" else zipfile.ZIP_STORED),result
    assert magic==("42495a494349445802" if mode=="compact" else "42495a494349445801"),result
    with p.open("rb") as f: result["apk_sha256"]=hashlib.file_digest(f,"sha256").hexdigest()
    print(json.dumps(result,indent=2))
