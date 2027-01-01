"""Adapt the existing 0.3.x measurement fixture to 0.5.0 menus and online app ID."""
from pathlib import Path
import sys
p=Path('qa/device/src/biz/tujia/ime/perf/PerformanceTest.java')
s=p.read_text()
orig='''        tap(mode);
        if (find("更多") != null) {
            tap(await("更多", true));
            tap(await("汉字记音", true));
        }'''
new='''        tap(mode);
        if (find("设置") != null) {
            tap(await("设置", true));
            tap(await("汉字谐音", true));
            await("拼音", true);
        } else if (find("更多") != null) {
            tap(await("更多", true));
            tap(await("汉字记音", true));
        }'''
assert s.count(orig)==1
s=s.replace(orig,new)
if sys.argv[1]=='online':
    s=s.replace('private static final String PKG = "biz.tujia.ime";','private static final String PKG = "biz.tujia.ime.online.academy.typing";')
    s=s.replace('biz.tujia.ime/.TujiaIme','biz.tujia.ime.online.academy.typing/biz.tujia.ime.TujiaIme')
# Sample PSS after each cold ready event, outside the timing interval.
old='''        metric("cold_lexical", i, System.nanoTime() - start);
        clearKnownDraft();'''
new='''        metric("cold_lexical", i, System.nanoTime() - start);
        dump("cold_mem_" + i, shell("dumpsys meminfo " + PKG));
        clearKnownDraft();'''
assert s.count(old)==1
p.write_text(s.replace(old,new))
