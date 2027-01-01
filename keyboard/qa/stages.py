"""Instrument a throw-away debug APK only; keep all release sources unchanged."""
from pathlib import Path
base=Path("app/src/main/java/biz/tujia/ime")
def patch(s,old,new):
    assert s.count(old)==1,(old,s.count(old))
    return s.replace(old,new)
q=base/'CandidateEngine.java'
s=q.read_text()
s=patch(s,'    private Map<String, String> loadHandwritingIpa(', '    private static Map<String, String> loadHandwritingIpa(')
s=patch(s,'    private long model;', '''    private long model;
    static Map<String,String> qaIpa;
    static Map<Integer,HandTones> qaTones;
    static void qaIpaLoad(ContentAssets a) throws IOException {qaIpa=loadHandwritingIpa(a.open("handwriting-ipa.tsv"));}
    static void qaTonesLoad(ContentAssets a) throws IOException {qaTones=loadHandTones(a.open("handwriting-tones.tsv"));}
    ''')
s=patch(s,'''        handwritingIpa = loadHandwritingIpa(ipa);
        handwritingTones = loadHandTones(tones);
        model = NativeCore.mapLexicon''','''        handwritingIpa = qaIpa;
        handwritingTones = qaTones;
        model = NativeCore.mapLexicon''')
q.write_text(s)
q=base/'TujiaIme.java'
s=q.read_text()
st=s.index('        try {\n            verbEndings = new VerbEndings(')
en=s.index('        userDictionary = new UserDictionary',st)
s=s[:st]+'''        qaLog("service_created");
        registerReceiver(qaReceiver, new android.content.IntentFilter("biz.tujia.ime.QA_STEP"),
            "android.permission.DUMP",null,android.content.Context.RECEIVER_EXPORTED);
'''+s[en:]
s=s.replace('        LexiconStore.load(this, this);','        qaLog("service_no_dictionary");')
s=patch(s,'        LexiconStore.detach(this);','        unregisterReceiver(qaReceiver);\n        LexiconStore.detach(this);')
s=patch(s,'    private CandidateEngine engine;', '''    private CandidateEngine engine;
    private int qaMode=0;
    private CandidateEngine qaReady;
    private void qaLog(String stage) {
        Runtime r = Runtime.getRuntime();
        android.util.Log.i("BizicAudit","java stage="+stage+" alloc="+android.os.Debug.getNativeHeapAllocatedSize()+
            " heap="+android.os.Debug.getNativeHeapSize()+" java="+(r.totalMemory()-r.freeMemory())+
            " pid="+android.os.Process.myPid()+" dose="+qaMode+" core="+(qaReady!=null)+
            " elapsed="+android.os.SystemClock.elapsedRealtime());
    }
    private void qaStage(String phase) throws Exception {
        qaLog("before_"+phase);
        switch(phase) {
          case "verb":
            verbEndings = new VerbEndings(ContentChannel.assets(this).open("verb-hosts.tsv"));
            break;
          case "ipa": CandidateEngine.qaIpaLoad(ContentChannel.assets(this)); break;
          case "tones": CandidateEngine.qaTonesLoad(ContentChannel.assets(this)); break;
          case "lib": Class.forName("biz.tujia.ime.NativeCore"); break;
          case "core":
            try (android.content.res.AssetFileDescriptor fd = ContentChannel.lexicon(this)) {
                qaReady=new CandidateEngine(fd,null,null);
            }
            break;
          case "exact": qaMode=1; onLexiconLoaded(qaReady); break;
          case "complete": qaMode=2; updateCandidates(); break;
          case "predict": qaMode=3; updateCandidates(); break;
          case "reverse": qaMode=4; updateCandidates(); break;
          case "gc": System.gc(); break;
          case "close":
            engine=null;
            if (qaReady!=null) {qaReady.close();qaReady=null;}
            CandidateEngine.qaIpa=null;CandidateEngine.qaTones=null;verbEndings=null;
            break;
          case "probe": break;
          default: throw new IllegalArgumentException(phase);
        }
        qaLog("after_"+phase);
    }
    private final android.content.BroadcastReceiver qaReceiver = new android.content.BroadcastReceiver() {
        @Override public void onReceive(android.content.Context c, android.content.Intent i) {
            try {
                qaStage(i.getStringExtra("stage"));
                setResultCode(42);
            }catch(Throwable e){
                android.util.Log.e("BizicAudit","Receiver error",e);
                setResultCode(19);
            }
        }
    };''')
s=patch(s,'''        if (engine == null) {
            wordHints = syllableHints = Collections.emptyList();
            return items;''','''        if (engine == null || qaMode < 3) {
            wordHints = syllableHints = Collections.emptyList();
            return items;''')
s=patch(s,'wordCompletions = engine == null || draft.isEmpty()','wordCompletions = qaMode < 2 || engine == null || draft.isEmpty()')
s=patch(s,'KeyboardSettings.chineseReverse(this) ? KeyboardSettings.chineseInputOptions(this) : null);','qaMode>=4 && KeyboardSettings.chineseReverse(this) ? KeyboardSettings.chineseInputOptions(this) : null);')
q.write_text(s)
