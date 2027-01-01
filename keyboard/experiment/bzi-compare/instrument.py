"""Identical experimental-only readiness instrumentation for all three binaries."""
from pathlib import Path
p=Path('keyboard/app/src/main/java/biz/tujia/ime/LexiconStore.java')
s=p.read_text()
before='            Process.setThreadPriority(Process.THREAD_PRIORITY_BACKGROUND);'
after=before+'\n            long benchmarkStarted = android.os.SystemClock.elapsedRealtimeNanos();'
assert s.count(before)==1
s=s.replace(before,after)
before='            CandidateEngine completed = result;'
after='''            long benchmarkReady = android.os.SystemClock.elapsedRealtimeNanos();
            CandidateEngine completed = result;'''
assert s.count(before)==1
s=s.replace(before,after)
before='''                if (observer != null) observer.onLexiconLoaded(cached);
            });'''
after=before+'''
            android.os.Debug.MemoryInfo mi = new android.os.Debug.MemoryInfo();
            android.os.Debug.getMemoryInfo(mi);
            Log.i("BizicLexiconBench", "engine_ready_ms=" + ((benchmarkReady - benchmarkStarted) / 1000000.0)
                    + " pss_kb=" + mi.getTotalPss() + " private_dirty_kb=" + mi.getTotalPrivateDirty()
                    + " ok=" + (completed != null));'''
assert s.count(before)==1
p.write_text(s.replace(before,after))
