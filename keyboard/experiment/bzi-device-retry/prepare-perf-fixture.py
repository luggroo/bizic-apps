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
        tap(await("设置", true));
        tap(await("汉字谐音", true));
        await("g", true);'''
assert s.count(orig)==1
s=s.replace(orig,new)
if sys.argv[1]=='online':
    s=s.replace('private static final String PKG = "biz.tujia.ime";','private static final String PKG = "biz.tujia.ime.online.academy.typing";')
# Use the exact registered component passed by the host for both channels.
s=s.replace('private String baseline;', 'private String baseline, targetIme;')
s=s.replace('baseline = args.getString("baseline");', 'baseline = args.getString("baseline");\n        targetIme = args.getString("component");')
assert s.count('shell("ime set biz.tujia.ime/.TujiaIme")')==3
s=s.replace('shell("ime set biz.tujia.ime/.TujiaIme")', 'shell("ime set " + targetIme)')
s=s.replace('if (baseline == null || !baseline.matches', 'if (targetIme == null || !targetIme.startsWith(PKG + "/") || !targetIme.matches("[A-Za-z0-9_./]+")) throw new IllegalArgumentException("Invalid measured IME component");\n            if (baseline == null || !baseline.matches')
# Sample PSS after each cold ready event, outside the timing interval.
old='''        metric("cold_lexical", i, System.nanoTime() - start);
        clearKnownDraft();'''
new='''        metric("cold_lexical", i, System.nanoTime() - start);
        dump("cold_mem_" + i, shell("dumpsys meminfo " + PKG));
        clearKnownDraft();'''
assert s.count(old)==1
s=s.replace(old,new)
# Separate first-use from later process-cold observations.
s=s.replace('metric("cold_visible", i,', 'metric(i==0 ? "first_cold_visible" : "cold_visible", i,')
s=s.replace('metric("cold_lexical", i,', 'metric(i==0 ? "first_cold_lexical" : "cold_lexical", i,')
# Use the native v0.5 candidate for 架, not the older abbreviated gloss.
assert s.count('吃、咬，架') == 5
s=s.replace('吃、咬，架', 'native-ga-for-架')
orig='        for (AccessibilityNodeInfo n : root.findAccessibilityNodeInfosByText(label)) {\n            try {\n                if (!n.refresh() || !n.isVisibleToUser()) continue;\n                if (!label.equals(String.valueOf(n.getContentDescription())) && !label.equals(String.valueOf(n.getText()))) continue;'
new='        boolean nativeGa = label.equals("native-ga-for-架");\n        for (AccessibilityNodeInfo n : root.findAccessibilityNodeInfosByText(nativeGa ? "架" : label)) {\n            try {\n                if (!n.refresh() || !n.isVisibleToUser()) continue;\n                String description = String.valueOf(n.getContentDescription());\n                if (nativeGa) {\n                    if (!description.contains("吃；咬") || !description.endsWith("，架")) continue;\n                } else if (!label.equals(description) && !label.equals(String.valueOf(n.getText()))) continue;'
assert s.count(orig)==1
s=s.replace(orig,new)
orig='        Rect g = await("g", true), a = await("a", true);\n        StringBuilder text = new StringBuilder();\n        for (int i = -2; i < keys; i++) {\n            tap(g);\n            tap(a);'
new='        StringBuilder text = new StringBuilder();\n        for (int i = -2; i < keys; i++) {\n            tap(await("g", true));\n            tap(await("a", true));'
assert s.count(orig)==1
s=s.replace(orig,new)
# IME switch can race with a force-stop on API 35. Discard the entire
# unsuccessful attempt and restart from the system IME; do not include its
# partial visible-time mark. A retried fresh install is explicitly labelled.
original='    private void coldRound(int i) throws Exception {'
replacement='''    private void coldRound(int i) throws Exception {
        AssertionError last = null;
        for (int attempt = 0; attempt < 3; attempt++) {
            try { coldRoundAttempt(i, attempt); return; }
            catch (AssertionError error) {
                last = error;
                dump("invalid_cold_attempt", i + "," + attempt + "," + error.getMessage());
            }
        }
        throw last;
    }

    private void coldRoundAttempt(int i, int roundAttempt) throws Exception {'''
assert s.count(original)==1
s=s.replace(original,replacement)
s=s.replace('        long start = System.nanoTime();\n        shell("ime set " + targetIme);',
            '        shell("ime enable " + targetIme);\n        long start = System.nanoTime();\n        shell("ime set " + targetIme);')
s=s.replace('SystemClock.uptimeMillis() + 90000', 'SystemClock.uptimeMillis() + 25000')
original='''        metric(i==0 ? "first_cold_visible" : "cold_visible", i, System.nanoTime() - start);
        showKnownWord(mode);
        metric(i==0 ? "first_cold_lexical" : "cold_lexical", i, System.nanoTime() - start);
        dump("cold_mem_" + i, shell("dumpsys meminfo " + PKG));
        clearKnownDraft();'''
replacement='''        long visibleNanos = System.nanoTime() - start;
        showKnownWord(mode);
        long lexicalNanos = System.nanoTime() - start;
        String memory = shell("dumpsys meminfo " + PKG);
        clearKnownDraft();
        String prefix = i == 0 ? (roundAttempt == 0 ? "first_cold_" : "retry_first_cold_") : "cold_";
        metric(prefix + "visible", i, visibleNanos);
        metric(prefix + "lexical", i, lexicalNanos);
        dump("cold_mem_" + i, memory);'''
assert s.count(original)==1
p.write_text(s.replace(original,replacement))
