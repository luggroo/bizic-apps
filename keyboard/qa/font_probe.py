"""Test-only candidate scale bins and recognition shutdown, never part of a regular build."""
from pathlib import Path
def rep(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
p=Path("app/src/main/java/biz/tujia/ime/TujiaIme.java")
s=p.read_text()
s=rep(s,'case "probe": break;','''case "handrelease": OfflineHandwritingPad.qaRelease(); break;
          case "probe": break;''')
s=rep(s,'form.setTextSize(TypedValue.COMPLEX_UNIT_PX, Math.max(sp(16), Math.min(preferred, preferred * room / Math.max(1f, natural))));','''float allowed = Math.max(sp(16), Math.min(preferred, preferred * room / Math.max(1f, natural)));
        int bucket = formSp();
        while (bucket > 16 && sp(bucket) > allowed + .01f) bucket -= 2;
        form.setTextSize(TypedValue.COMPLEX_UNIT_PX, sp(Math.max(16,bucket)));''')
s=rep(s,'if (Math.abs(view.getTextScaleX() - scale) > .001f)', '''if (minimumScale == .78f || minimumScale == .55f) {
            scale=Math.max(minimumScale,(float)Math.floor(scale*10f+.0001f)/10f);
        }
        if (Math.abs(view.getTextScaleX() - scale) > .001f)''')
p.write_text(s)
p,=Path('app/src/handwriting').rglob('OfflineHandwritingPad.java')
s=rep(p.read_text(),'private static IsmanticRecognizer recognizer;', '''private static IsmanticRecognizer recognizer;
    static void qaRelease() {
        WORKER.execute(() -> {
            boolean wasOpen=recognizer!=null;
            if(wasOpen) {recognizer.close();recognizer=null;}
            android.util.Log.i("BizicAudit","hand_release="+wasOpen+" elapsed="+android.os.SystemClock.elapsedRealtime());
        });
    }''')
p.write_text(s)
