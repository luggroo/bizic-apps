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
s=s.replace(original,replacement)

# Stabilize *before* injecting each touch. Never retry or adapt the expected
# text after a touch has been sent. These waits are not in tap-to-render times.
def replace_once(old, new):
    global s
    assert s.count(old) == 1, repr(old)
    s = s.replace(old, new)

replace_once('''    private void coldRound(int i) throws Exception {
        AssertionError last = null;''', '''    private static final class TransientImeSwitch extends AssertionError {
        TransientImeSwitch(String detail) { super(detail); }
    }

    private void coldRound(int i) throws Exception {
        TransientImeSwitch last = null;''')
replace_once('''            catch (AssertionError error) {
                last = error;
                dump("invalid_cold_attempt",''', '''            catch (TransientImeSwitch error) {
                last = error;
                dump("invalid_cold_attempt",''')
replace_once('throw new AssertionError("Baseline keyboard not served: "', 'throw new TransientImeSwitch("Baseline keyboard not served: "')
replace_once('throw new AssertionError("Cold process still present: "', 'throw new TransientImeSwitch("Cold process still present: "')
# Make the package process cold without force-stopping it: force-stop sets
# Android's stopped state, which can prevent the selected IME from binding.
# A fresh install with no IME process needs no process-management command.
replace_once('''        String stopped = shell("am force-stop " + PKG).trim();
        String pid = "";
        for (int attempt = 0; attempt < 20; attempt++) {
            pid = shell("pidof " + PKG).trim();
            if (pid.isEmpty()) break;
            SystemClock.sleep(50);
        }
        if (!pid.isEmpty()) throw new TransientImeSwitch("Cold process still present: " + pid + ", switch=" + switched + ", stop=" + stopped);''', '''        makeProcessCold(switched);''')
replace_once('''    private Rect awaitTypingHeader() {''', r'''    private void makeProcessCold(String switched) throws Exception {
        String pid = shell("pidof " + PKG).trim();
        if (pid.isEmpty()) return;
        String killed = shell("am kill " + PKG).trim();
        pid = waitForProcessExit(1000);
        if (!pid.isEmpty() && ("1".equals(shell("getprop ro.kernel.qemu").trim())
                || "1".equals(shell("getprop ro.boot.qemu").trim()))) {
            // Test-emulator fallback only. The production app is never
            // force-stopped and its stopped-package state remains unchanged.
            // All interpolated PIDs come from pidof and must be numeric.
            pid = shell("pidof " + PKG).trim();
            if (!pid.isEmpty()) {
                String[] pids = pid.split("\\s+");
                for (String value : pids) {
                    if (!value.matches("[1-9][0-9]*") || "1".equals(value))
                        throw new TransientImeSwitch("Unexpected pidof result: " + pid);
                }
                killed += ", su: " + shell("su 0 kill -9 " + String.join(" ", pids)).trim();
            }
            pid = waitForProcessExit(2000);
        }
        if (!pid.isEmpty()) throw new TransientImeSwitch("Cold process still present: " + pid
                + ", switch=" + switched + ", kill=" + killed);
    }

    private String waitForProcessExit(long timeoutMs) throws Exception {
        long end = SystemClock.uptimeMillis() + timeoutMs;
        String pid;
        do {
            pid = shell("pidof " + PKG).trim();
            if (pid.isEmpty()) return pid;
            SystemClock.sleep(50);
        } while (SystemClock.uptimeMillis() < end);
        return pid;
    }

    private Rect awaitTypingHeader() {''')
replace_once('''        Rect mode = awaitTypingHeader();
        long visibleNanos = System.nanoTime() - start;''', '''        Rect mode;
        try {
            mode = awaitTypingHeader();
        } catch (AssertionError error) {
            // No keyboard touches have happened yet. A wrong active IME is
            // an infrastructure switch failure; a visible target IME with
            // broken controls, or any later touch failure, must fail the test.
            if (!PKG.equals(imeWindowPackage())) throw new TransientImeSwitch(error.getMessage());
            throw error;
        }
        long visibleNanos = System.nanoTime() - start;''')

replace_once('''    private void selectHan(Rect mode) {
        tap(mode);
        tap(await("设置", true));
        tap(await("汉字谐音", true));
        await("g", true);
    }

    private void showKnownWord(Rect mode) {
        selectHan(mode);
        tap(await("g", true));
        tap(await("a", true));
        await("native-ga-for-架", true);
    }

    private void clearKnownDraft() {
        tap(await("退格", true));
        tap(await("退格", true));
    }''', '''    private void selectHan(Rect mode) {
        // The supplied header rectangle may be from the previous layout.
        // Reacquire each control immediately before injecting its touch.
        tap(stable("拼音", null));
        tap(stable("设置", "拼音"));
        tap(stable("汉字谐音", "拼音"));
        await("返回键盘", false);
    }

    private void showKnownWord(Rect mode) {
        selectHan(mode);
        // v0.5.0 HAN mode commits the raw ASCII draft to the editor as
        // each key is entered (TujiaIme.appendDraft / commitTypedText).
        expectText(host.words, "");
        tap(stable("g", "拼音"));
        expectText(host.words, "g");
        tap(stable("a", "拼音"));
        expectText(host.words, "ga");
        // Visibility only; no candidate touch here. Preserve the first
        // visible-candidate signal rather than requiring it to settle.
        await("native-ga-for-架", true);
    }

    private void clearKnownDraft() {
        expectText(host.words, "ga");
        tap(stable("退格", "拼音"));
        expectText(host.words, "g");
        tap(stable("退格", "拼音"));
        expectText(host.words, "");
    }''')

replace_once('''    private void timeSelections() throws Exception {
        StringBuilder text = new StringBuilder();
        for (int i = -2; i < keys; i++) {
            tap(await("g", true));
            tap(await("a", true));
            Rect choice = await("native-ga-for-架", true);
            text.append("架");
            measure("choice", i, choice, host.words, text.toString());
        }
    }

    private void timeDirectKeys() throws Exception {
        runOnMainSync(() -> host.show(host.direct));
        await("英文直输", true);
        Rect a = await("a", true);
        StringBuilder text = new StringBuilder();
        for (int i = -2; i < keys; i++) {
            text.append('a');
            if (pace > 0) SystemClock.sleep(pace);
            String observed = measure("letter", i, freshKeys ? await("a", true) : a, host.direct, text.toString());
            if (observed != null) { text.setLength(0); text.append(observed); }
        }
    }

    private String measure(String name, int i, Rect key, PerfEditor.MeasuredField field, String expected) throws Exception {
        PerfEditor.Sample sample = new PerfEditor.Sample(expected);
        int[] calls = new int[1];
        long previousClicks = clickEvents;
        runOnMainSync(() -> { field.sample = sample; calls[0] = field.commitCalls; });
        long start = tap(key);''', '''    private void timeSelections() throws Exception {
        expectText(host.words, "");
        StringBuilder text = new StringBuilder();
        for (int i = -2; i < keys; i++) {
            String before = text.toString();
            expectText(host.words, before);
            tap(stable("g", "拼音"));
            expectText(host.words, before + "g");
            tap(stable("a", "拼音"));
            expectText(host.words, before + "ga");
            text.append("架");
            measure("choice", i, "native-ga-for-架", "拼音", host.words, before + "ga", text.toString());
        }
    }

    private void timeDirectKeys() throws Exception {
        runOnMainSync(() -> host.show(host.direct));
        await("英文直输", true);
        expectText(host.direct, "");
        StringBuilder text = new StringBuilder();
        for (int i = -2; i < keys; i++) {
            String before = text.toString();
            text.append('a');
            if (pace > 0) SystemClock.sleep(pace);
            measure("letter", i, "a", "英文直输", host.direct, before, text.toString());
        }
    }

    private void measure(String name, int i, String label, String anchor,
                         PerfEditor.MeasuredField field, String before, String expected) throws Exception {
        expectText(field, before);
        PerfEditor.Sample sample = new PerfEditor.Sample(expected);
        int[] calls = new int[1];
        Rect key = stable(label, anchor);
        long deadline = SystemClock.uptimeMillis() + 15000;
        while (true) {
            expectText(field, before);
            runOnMainSync(() -> { field.sample = sample; calls[0] = field.commitCalls; });
            Rect current = freshControl(label, anchor);
            if (current != null && current.equals(key)) {
                key = current;
                break;
            }
            // No touch has been sent. Disarm, then wait for the new layout.
            runOnMainSync(() -> field.sample = null);
            if (SystemClock.uptimeMillis() >= deadline)
                throw new AssertionError("Control moved before touch: " + label);
            key = stable(label, anchor);
        }
        long previousClicks = clickEvents;
        long start = tap(key);''')

replace_once('''            Rect liveKey = find(name.equals("letter") ? "a" : "native-ga-for-架");''',
             '''            Rect liveKey = freshControl(label, anchor);''')
replace_once('''            misses++;
            if (!name.equals("letter")) throw new AssertionError("Expected selection was not drawn");
            return actual[0];''', '''            misses++;
            throw new AssertionError("Expected " + name + " was not drawn");''')
replace_once('''        return null;
    }

    // Return the guest monotonic timestamp immediately before ACTION_UP enters Android's dispatcher.''',
             '''        expectText(field, expected);
    }

    // Return the guest monotonic timestamp immediately before ACTION_UP enters Android's dispatcher.''')

replace_once('''    private Rect find(String label) {''', '''    private Rect freshFind(String label) {
        if (root != null) { root.recycle(); root = null; }
        return find(label);
    }

    private Rect freshControl(String label, String anchor) {
        if (anchor == null) return freshFind(label);
        if (freshFind(anchor) == null) return null;
        return find(label);
    }

    private Rect stable(String label, String anchor) {
        long deadline = SystemClock.uptimeMillis() + 15000;
        long sameSince = 0;
        int observations = 0;
        Rect last = null;
        do {
            Rect current = freshControl(label, anchor);
            long now = SystemClock.uptimeMillis();
            if (current == null) {
                last = null;
                sameSince = 0;
                observations = 0;
            } else if (last == null || !last.equals(current)) {
                last = new Rect(current);
                sameSince = now;
                observations = 1;
            } else if (++observations >= 4 && now - sameSince >= 220) {
                return current;
            }
            SystemClock.sleep(30);
        } while (SystemClock.uptimeMillis() < deadline);
        throw new AssertionError("Control did not settle: " + label + ", anchor=" + anchor
                + ", last=" + last + ", IME=" + imeWindowPackage());
    }

    private Rect find(String label) {''')

p.write_text(s)
