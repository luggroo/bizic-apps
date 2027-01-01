#!/usr/bin/env python3
"""Inject synthetic-host-only latency and order probes into disposable Android QA builds."""
from pathlib import Path
src=Path("app/src/main/java/biz/tujia/ime/TujiaIme.java")
s=src.read_text()
def patch(old,new):
    global s
    assert s.count(old)==1,(old,s.count(old))
    s=s.replace(old,new)
patch("        keyboardFrame = new FrameLayout(this);",'''        keyboardFrame = new FrameLayout(this) {
            @Override public boolean dispatchTouchEvent(android.view.MotionEvent ev) {
                if (ev.getActionMasked()==android.view.MotionEvent.ACTION_UP) qaUp=qaNs();
                return super.dispatchTouchEvent(ev);
            }
        };
        View qaRoot=keyboardFrame;
        qaRoot.getViewTreeObserver().addOnPreDrawListener(() -> {
            if(qaRoot==keyboardFrame && qaShown!=null) qaShown.pre=qaNs();
            return true;
        });''')
patch('        choices = row();','''        choices = new LinearLayout(this) {
            @Override protected void dispatchDraw(android.graphics.Canvas canvas) {
                final QaEvent event=qaShown;
                long draw=qaNs();
                super.dispatchDraw(canvas);
                long end=qaNs();
                if (event!=null && this==TujiaIme.this.choices && isAttachedToWindow()
                        && isShown() && event.draft.equals(TujiaIme.this.draft))
                    qaSample(this,event,draw,end);
            }
        };
        choices.setOrientation(LinearLayout.HORIZONTAL);''')
patch('    private void typeChar(char c) {',r'''    // This class is inserted solely in the short-lived debug APK. Only a synthetic
    // event targeting the offline fixture can start a measurement. No host text read.
    private long qaUp;
    private int qaId;
    private QaEvent qaKey, qaShown;
    private static long qaNs() {return android.os.SystemClock.elapsedRealtimeNanos();}
    private static final java.util.concurrent.ExecutorService qaLogger =
        java.util.concurrent.Executors.newSingleThreadExecutor();
    private static final class QaEvent {
        long up,key,start,complete,lookup,rank,build,pre;
        int id,version,frame,first;
        String draft,mode,hash;
        List<CandidateEngine.Candidate> ordered;
        int[] lastBounds;
        String[] lastNames;
        // A deterministic encoding of all ordered commit, sense and presentation fields.
        // Candidate objects are immutable after construction in a normal typing query.
        String digest() throws Exception {
            if(hash!=null)return hash;
            java.security.MessageDigest sha=java.security.MessageDigest.getInstance("SHA-256");
            java.io.DataOutputStream w=new java.io.DataOutputStream(new java.security.DigestOutputStream(
                new java.io.OutputStream(){
                    @Override public void write(int v){}
                    @Override public void write(byte[] bytes,int off,int len){}
                },sha));
            w.writeInt(ordered.size());
            for(CandidateEngine.Candidate c:ordered) {
                for(String s:new String[]{c.text,c.meaning,c.shortMeaning,c.sourceSpelling,c.kind.name(),
                        c.lexemeIds,c.lastSyllable,c.hanSenseId}) {
                    if(s==null){w.writeInt(-1);continue;}
                    byte[] bytes=s.getBytes(java.nio.charset.StandardCharsets.UTF_8);
                    w.writeInt(bytes.length);w.write(bytes);
                }
                w.writeInt(c.consumed);w.writeInt(c.handPrefixLength);
                w.writeBoolean(c.syllableOnly);w.writeBoolean(c.exactHandCompletion);
                w.writeBoolean(c.chineseReverse);w.writeBoolean(c.plainHanLoan);
                w.writeInt(c.joinedHanRanges==null?-1:c.joinedHanRanges.length);
                if(c.joinedHanRanges!=null)for(int range:c.joinedHanRanges)w.writeInt(range);
            }
            w.flush();
            return hash=android.util.Base64.encodeToString(sha.digest(),android.util.Base64.NO_WRAP);
        }
    }
    private static void qaSample(LinearLayout row,QaEvent event,long draw,long end) {
        int n=event.ordered.isEmpty()?0:row.getChildCount();
        int[] b=new int[n*4], loc=new int[2]; String[] names=new String[n];
        for(int j=0;j<n;j++) {
            View v=row.getChildAt(j);v.getLocationOnScreen(loc);
            b[4*j]=loc[0];b[4*j+1]=loc[1];
            b[4*j+2]=loc[0]+v.getWidth();b[4*j+3]=loc[1]+v.getHeight();
            names[j]=String.valueOf(v.getTag());
        }
        if(java.util.Arrays.equals(b,event.lastBounds)&&java.util.Arrays.equals(names,event.lastNames))return;
        event.lastBounds=b;event.lastNames=names;
        long pre=event.pre;
        int frame=++event.frame;
        // No serialization, hashing or file IO in the IME's layout or draw path.
        qaLogger.execute(() -> {
            try {
                org.json.JSONArray xy=new org.json.JSONArray(), items=new org.json.JSONArray();
                org.json.JSONArray model=new org.json.JSONArray();
                for(int j=0;j<names.length;j++){
                    org.json.JSONArray box=new org.json.JSONArray();
                    for(int k=0;k<4;k++)box.put(b[4*j+k]);
                    xy.put(box);items.put(names[j]);
                    model.put(j+event.first<event.ordered.size()?event.ordered.get(j+event.first).text:"<unexpected>");
                }
                org.json.JSONObject record=new org.json.JSONObject()
                    .put("id",event.id).put("mode",event.mode).put("draft",event.draft)
                    .put("up",event.up).put("key",event.key).put("start",event.start)
                    .put("complete",event.complete).put("lookup",event.lookup).put("rank",event.rank)
                    .put("build",event.build).put("pre",pre).put("draw",draw).put("end",end)
                    .put("frame",frame).put("version",event.version).put("first",event.first)
                    .put("count",event.ordered.size()).put("hash",event.digest())
                    .put("model",model).put("items",items).put("xy",xy);
                android.util.Log.i("BizicFrame",record.toString());
            }catch(Exception error){android.util.Log.e("BizicFrame","qa record failed",error);}
        });
    }
    private void typeChar(char c) {
        long keyNs=qaNs();
        EditorInfo qaInfo=getCurrentInputEditorInfo();
        qaKey=null;
        if(qaInfo!=null && "biz.tujia.ime.e2e".equals(qaInfo.packageName)
                && !direct && (mode==SPELL||mode==HAN) && c>='a'&&c<='z'){
            QaEvent e=new QaEvent();e.id=++qaId;e.up=qaUp;e.key=keyNs;
            e.mode=mode==HAN?"han":orthography==CandidateEngine.Orthography.YE?"ye":"marked";
            qaKey=e;
        }
        try {qaOriginalTypeChar(c);} finally {qaKey=null;}
    }
    private void qaOriginalTypeChar(char c) {''')
patch('            wordCompletions = engine == null || draft.isEmpty()','''            if(qaKey!=null){qaKey.draft=draft;qaKey.start=qaNs();}
            wordCompletions = engine == null || draft.isEmpty()''')
patch('            List<CandidateEngine.Candidate> dictionary = engine == null || draft.isEmpty()', '''            if(qaKey!=null)qaKey.complete=qaNs();
            List<CandidateEngine.Candidate> dictionary = engine == null || draft.isEmpty()''')
patch('                    ? Collections.emptyList() : typingMatches(output);','''                    ? Collections.emptyList() : typingMatches(output);
            if(qaKey!=null)qaKey.lookup=qaNs();''')
patch('    private void showCandidates() {\n        mixEndings();','''    private void showCandidates() {
        mixEndings();
        QaEvent p=qaKey;
        if(p==null && qaShown!=null && qaShown.draft.equals(draft) && mode<=HAN && !direct) {
            // Distinguish re-layout / re-query and manual page changes from another letter.
            QaEvent prev=qaShown;
            p=new QaEvent();p.id=prev.id;p.version=prev.version+1;p.up=prev.up;p.key=prev.key;
            p.draft=draft;p.mode=prev.mode;
        }
        if(p!=null)p.rank=qaNs();
        qaBuildCards();
        if(p!=null && p.draft!=null && p.draft.equals(draft)){
            p.build=qaNs();p.first=pageStart;p.ordered=candidates;
            qaShown=p;
        }else qaShown=null;
    }
    private void qaBuildCards() {''')
patch('            LinearLayout card = addCandidateCard(gloss, form, hint + description, () -> choose(c));',
      '''            LinearLayout card = addCandidateCard(gloss, form, hint + description, () -> choose(c));
            card.setTag(c.text);''')
src.write_text(s)
