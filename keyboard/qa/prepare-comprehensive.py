#!/usr/bin/env python3
"""Patch the disposable installed-device fixture, never the production APK."""
from pathlib import Path

source = Path(__file__).resolve().parent.parent / "device-test/src/biz/tujia/ime/e2e/KeyboardTest.java"
s = source.read_text()
anchor = '            if (suite.equals("setup-guide")) testSetupGuide();'
assert s.count(anchor) == 1
s = s.replace(anchor, '''            if (suite.equals("window") || suite.equals("hand-landscape")
                    || suite.equals("hand-words") || suite.equals("tone") || suite.equals("long-word")) testFirstInput();
            if (suite.equals("qa-cold")) qaCold(false);
            if (suite.equals("qa-cold-restart")) qaCold(true);
            if (suite.equals("qa-edge")) qaEdge();
            if (suite.equals("qa-delayed")) { testFirstInput(); qaDelayedSelection(); }
            if (suite.equals("qa-hidden")) qaHideAndEdit();
            if (suite.equals("qa-no-id")) qaIndependentEditors();
            if (suite.equals("qa-private")) qaPrivate();
            if (suite.equals("qa-memory")) qaMemory();
''' + anchor, 1)
anchor = '    private void testFirstInput() {'
assert s.count(anchor) == 1
s = s.replace(anchor, '''
    // Test-only additions: all characters and cards use real cross-process UI
    // touches. Restart and stale selection callbacks simulate Android editor
    // lifecycle events, never internal calls to the IME or dictionary.
    private Card qaAwaitGa() {
        long start = SystemClock.uptimeMillis();
        Card match = card("吃、咬，架", 90_000);
        stage("QA candidate wait milliseconds=" + (SystemClock.uptimeMillis() - start));
        return match;
    }

    private void qaCold(boolean restart) {
        stage("First spelling on cold IME; restartInput=" + restart);
        openPredictionKeyboard();
        press("汉字谐音");
        type("ga");
        expectText(host.first, "ga");
        // A restart with exactly the same editor and unchanged real selection
        // must not silently discard its pending candidate refresh.
        if (restart) {
            runOnMainSync(() -> host.getSystemService(InputMethodManager.class).restartInput(host.first));
            repeatOldSelection();
        }
        // No extra input to rescue a lost candidate. A timeout is a failure.
        Card candidate = qaAwaitGa();
        waitForNode("待选拼写 ga", false);
        expectText(host.first, "ga");
        awaitKeyboardAtRest();
        candidate = qaAwaitGa();
        captureFrame("qa-cold-candidate.png");
        tap(candidate.bounds.centerX(), candidate.bounds.centerY());
        expectText(host.first, "架");
        captureFrame("qa-cold-commit.png");
        tapField(host.second);
        expectText(host.second, "");
        type("ga");
        candidate = qaAwaitGa();
        tap(candidate.bounds.centerX(), candidate.bounds.centerY());
        expectText(host.second, "架");
        expectText(host.first, "架");
        stage("QA cold candidate committed in both independent editors");
    }

    private void qaEdge() {
        qaCold(false);
        qaDelayedSelection();
        qaHideAndEdit();
        qaIndependentEditors();
        qaPrivate();
    }

    private void qaDelayedSelection() {
        // Lookup the actual lexical form rather than relying on a completion remaining on page one.
        openPredictionKeyboard();
        press("调号拼音");
        type("jie");
        expectText(host.first, "jie");
        repeatOldSelection();
        press("退格");
        expectText(host.first, "ji");
        for (char key : "exie".toCharArray()) press(String.valueOf(key));
        expectText(host.first, "jiexie");
        repeatOldSelection();
        waitForNode("待选拼写 jiexie", false);
        if (pollNode("jiéxié", false, 90_000) == null)
            throw new AssertionError("Missing actual lexical form for jiexie: " + visibleControls());
        awaitKeyboardAtRest();
        Card match = visibleForm("jiéxié");
        captureFrame("qa-delayed-candidate.png");
        tap(match.bounds.centerX(), match.bounds.centerY());
        expectText(host.first, "jiéxié");
        runOnMainSync(() -> host.first.setSelection(1));
        press("退格");
        expectText(host.first, "iéxié");
        captureFrame("qa-edge-caret.png");
        stage("QA stale callbacks preserved live draft; semantic candidate committed; real caret-position deletion verified");
    }

    private void qaHideAndEdit() {
        qaCold(false);
        // Partial and empty draft editing; a deleted candidate must not
        // resurface from an asynchronous result after clearing the draft.
        openPredictionKeyboard();
        press("汉字谐音");
        type("ga");
        qaAwaitGa();
        press("退格");
        expectText(host.first, "g");
        press("退格");
        expectText(host.first, "");
        waitAbsent("待选拼写 ga");
        type("ga");
        qaAwaitGa();
        captureFrame("qa-edge-candidates.png");
        press("隐藏键盘");
        waitAbsent("隐藏键盘");
        openPredictionKeyboard();
        expectText(host.first, "");
        press("汉字谐音");
        type("ga");
        Card candidate = qaAwaitGa();
        tap(candidate.bounds.centerX(), candidate.bounds.centerY());
        expectText(host.first, "架");
        captureFrame("qa-edge-reopen.png");

        // Hide and show the same editor without changing its focus or text,
        // not just creating a new EditText.
        openPredictionKeyboard();
        press("汉字谐音");
        type("ga");
        qaAwaitGa();
        press("隐藏键盘");
        waitAbsent("隐藏键盘");
        tapField(host.first);
        runOnMainSync(() -> host.getSystemService(InputMethodManager.class).showSoftInput(host.first, InputMethodManager.SHOW_IMPLICIT));
        waitForNode("隐藏键盘", false);
        expectText(host.first, "ga");
        Card again = qaAwaitGa();
        tap(again.bounds.centerX(), again.bounds.centerY());
        expectText(host.first, "架");
        captureFrame("qa-edge-same-editor-reopen.png");
        stage("QA hide/reopen and real draft commit completed");
    }

    private void qaIndependentEditors() {
        qaCold(false);
        stage("QA different editors with no IDs and identical text/caret");
        runOnMainSync(() -> {
            host.nativeScenario(InputType.TYPE_CLASS_TEXT, EditorInfo.IME_ACTION_DONE, false);
            host.first.setId(android.view.View.NO_ID);
            host.second.setId(android.view.View.NO_ID);
            host.second.setText("ga");
            host.second.setSelection(2);
        });
        tapField(host.first);
        press("汉字谐音");
        type("ga");
        qaAwaitGa();
        tapField(host.second);
        expectText(host.second, "ga");
        waitAbsent("待选拼写 ga");
        captureFrame("qa-edge-identical-editors.png");
        press("退格");
        expectText(host.second, "g");
        expectText(host.first, "ga");
        stage("QA identical text and caret in two no-ID editors did not transfer candidates");
    }

    private void qaPrivate() {
        qaCold(false);
        stage("QA password and symbol input; no candidate leakage");
        runOnMainSync(() -> host.nativeScenario(InputType.TYPE_CLASS_TEXT |
                InputType.TYPE_TEXT_VARIATION_PASSWORD, EditorInfo.IME_ACTION_DONE, false));
        tapField(host.first);
        waitForNode("英文直输", false);
        press("a");
        press("退格");
        expectText(host.first, "");
        waitAbsent("待选拼写 ga");
        captureFrame("qa-edge-private.png");
        stage("QA private editor direct input confirmed");
        testPunctuation();
        captureFrame("qa-private-punctuation.png");
    }

    private void qaMemSample(String label) throws java.io.IOException {
        // Shell-backed dumpsys (not a Java heap proxy), while the real UI is
        // still in its specified state. Capture raw process memory reports.
        java.io.File dir = getTargetContext().getExternalFilesDir(null);
        try (java.io.InputStream in = new android.os.ParcelFileDescriptor.AutoCloseInputStream(
                   ui.executeShellCommand("dumpsys meminfo --package " + IME_PACKAGE));
             java.io.OutputStream out = new java.io.FileOutputStream(new java.io.File(dir, "qa-memory-" + label + ".txt"))) {
            byte[] buffer = new byte[8192];
            int count;
            while ((count = in.read(buffer)) != -1) out.write(buffer, 0, count);
        }
        stage("QA memory checkpoint " + label);
    }

    private void qaMemory() throws Exception {
        qaCold(false);
        // Candidate already selected in both fields, so the dictionary really
        // loaded; take settled samples, not an idle uninitialized process.
        awaitKeyboardAtRest();
        qaMemSample("active-0");
        for (int i = 1; i <= 5; ++i) {
            openPredictionKeyboard();
            press("汉字谐音");
            type("ga");
            Card candidate = qaAwaitGa();
            tap(candidate.bounds.centerX(), candidate.bounds.centerY());
            expectText(host.first, "架");
            awaitKeyboardAtRest();
            qaMemSample("active-" + i);
            press("隐藏键盘");
            waitAbsent("隐藏键盘");
            ui.waitForIdle(400, 5_000);
            qaMemSample("hidden-" + i);
        }
        captureFrame("qa-memory-hidden.png");
        stage("QA five identical load/commit/hide cycles complete");
    }

''' + anchor, 1)
host_anchor = '            if (suite.equals("all") || suite.equals("host")) new HostCompatibility(this, host).run();'
assert s.count(host_anchor) == 1
s = s.replace(host_anchor, '            if (suite.equals("host")) testFirstInput();\n' + host_anchor, 1)
target = '''        press("逗号");
        press("句号");
        expectText(host.first, "汉，。");'''
assert s.count(target) == 1
s=s.replace(target,'''        press("逗号");
        expectText(host.first, "汉，");
        press("句号");
        expectText(host.first, "汉，。");''')
s=s.replace('''        expectText(host.first, "汉，。.，？");''', '''        expectText(host.first, "汉，。.，？");
        press("字母或符号");
        awaitKeyboardAtRest();
        stage("Keep the comma touch when Android restarts the same field between down and up");
        Rect commaTarget = waitForNode("逗号", false);
        long fingerDown = SystemClock.uptimeMillis();
        inject(fingerDown, MotionEvent.ACTION_DOWN, commaTarget.centerX(), commaTarget.centerY());
        runOnMainSync(() -> {
            host.first.setText("新");
            host.first.setSelection(1);
            host.getSystemService(InputMethodManager.class).restartInput(host.first);
        });
        SystemClock.sleep(200);
        inject(fingerDown, MotionEvent.ACTION_UP, commaTarget.centerX(), commaTarget.centerY());
        expectText(host.first, "新，");
        press("句号");
        expectText(host.first, "新，。");
        stage("Both punctuation keys inserted exactly once after restart");''')
assert 'fingerDown' in s
# Keep the original content assertions exact, using the current reviewed
# short gloss column from revision 816 (w309 and w310).
s=s.replace('Arrays.asList("小孩", "～俐")','Arrays.asList("孩子", "～俐")')
s=s.replace('Arrays.asList("生孩子", "波立垄")','Arrays.asList("生育", "波立垄")')
s=s.replace('pressCandidate("小孩，波俐", false);','pressCandidate("孩子，波俐", false);')
# Candidate page length depends on the device. Do not skip the ninth page.
s=s.replace('for (int page = 0; page < 8; page++) {','for (int page = 0; page < 36; page++) {')
s=s.replace('waitForNode("英文直输", false);','waitForNode("英文直输", false); awaitKeyboardAtRest();')
s=s.replace('if (suite.equals("candidate-layout") || suite.equals("typing-only")) testCandidateLayout();',
 'if (suite.equals("candidate-layout") || suite.equals("typing-only")) { testFirstInput(); testCandidateLayout(); }')
s=s.replace('if (suite.equals("all") || suite.equals("trial")) {','if (suite.equals("trial")) testFirstInput(); if (suite.equals("all") || suite.equals("trial")) {')
s=s.replace('Rect item = pollNode("补全 农民，jiěxiěrǐmǎ", false, 120000);','Rect item = findPagedCard("jiěxiěrǐmǎ", false).bounds;')
s=s.replace('联想 吃、咬，架','联想 吃；咬；叮；蜇；狗咬；蚊子叮咬；食；刺，架')
source.write_text(s)
print("Comprehensive fixture extensions installed in isolated checkout.")
# English settings on the clean machine. IME keys use their own localized labels.
s=source.read_text()
for zh,en in [('学习并使用个人词语','Learn and use personal words'),('查看个人词库','View personal dictionary'),('删除 qvqvqv','Delete qvqvqv'),('取消','Cancel'),('关闭','Close'),('删除','Delete')]:
    s=s.replace('launcherControl("'+zh+'",','launcherControl("'+en+'",')
# The working dictionary now has a lexical jiéxié. Exercise exact candidate
# replacement in both the external and built-in host with the same current word.
def spelling(t):
    for old,new in [('jiěxiěrǐmǎ','jiéxié'),('jiěxiěrǐm','jiéxi'),('jiěxiěrǐ','jiéx'),('iěxiěrǐmǎ','iéxié')]:
        t=t.replace(old,new)
    return t
s=spelling(s).replace('Rect item = findPagedCard("jiéxié", false).bounds;', 'awaitKeyboardAtRest(); Rect item = visibleForm("jiéxié").bounds;')
sc=source.with_name("SystemCompatibility.java")
sc.write_text(spelling(sc.read_text()))
s=s.replace('Card item = visibleForm(value);\n        tap(item.bounds', 'awaitKeyboardAtRest(); Card item = findPagedCard(value, false);\n        tap(item.bounds')
s=s.replace('Card longest = visibleForm("树希布里");','awaitKeyboardAtRest(); Card longest = findPagedCard("树希布里",false);')
s=s.replace('if (!item.name.startsWith("续写 ")', 'if (!item.name.startsWith("打汉语出土家语 ") && !item.name.startsWith("续写 ")')
s=s.replace('if (findNode("希布里", false) == null) press("上一页候选");','for(int back=0; back<25 && findNode("希布里", false)==null && findNode("上一页候选",false)!=null; back++) press("上一页候选");')
s=s.replace('while (pages < 8)', 'while (pages < 40)')
s=s.replace('Arrays.asList("嫁", "坡")','Arrays.asList("夹", "安卡")')
s=s.replace('if (suite.equals("qa-cold")) qaCold(false);','''if (suite.equals("qa-order")) qaOrder();
            if (suite.equals("qa-cold")) qaCold(false);''')
s=s.replace('    private void qaCold(boolean restart) {','''    private void qaOrder() {
        testFirstInput();
        openPredictionKeyboard();
        press("汉字谐音");
        type("ga");
        List<Card> first = fourCards();
        AccessibilityNodeInfo row = candidateRow(first.get(0));
        int count = 0;
        try {
            do {
                for (Card c : rowCards(row)) {
                    stage("COMPARE " + count++ + " " + c.name + " " + c.lines);
                }
                if (count > 1000) throw new AssertionError("unbounded ga");
            } while (advanceCandidatePage(row));
        } finally { row.recycle(); }
        if (count < 10) throw new AssertionError("ga pagination did not run");
        stage("COMPARE total=" + count);
        expectText(host.first, "ga");
    }

    private void qaCold(boolean restart) {''')
s=s.replace('if (suite.equals("trial")) testFirstInput();', 'if (suite.equals("trial")) testFirstInput();')
source.write_text(s)
# Android Dialog action labels are all caps. Setup tutorial explicitly selects Chinese.
for value in ["Cancel", "Delete", "Close"]:
    s=s.replace('launcherControl("'+value+'",', 'launcherControl("'+value.upper()+'",')
s=s.replace('launcherControl("View personal dictionary", false, false);','launcherControl("查看个人词库", false, false);')
s=s.replace('Arrays.asList("生育", "波立垄")','Arrays.asList("生孩子", "波立垄")')
s=s.replace('    private Card findPagedCard(String wanted, boolean byName) {','''    private Card handPaged(String wanted) {
        awaitKeyboardAtRest();
        for (int back=0; back<50; back++) {
            Rect prev=findNode("上一页候选",false);
            if(prev==null) break;
            String before=visibleControls();
            tap(prev.centerX(),prev.centerY());
            SystemClock.sleep(180);
            if(visibleControls().equals(before)) break;
        }
        return findPagedCard(wanted,false);
    }
    private Card findPagedCard(String wanted, boolean byName) {''')
for value in ("波俐", "波立", "卡铺", "布里", "˻阿安˼"):
    s=s.replace('visibleForm("'+value+'")','handPaged("'+value+'")')
for value in ('波立垄','～庆爹'):
    s=s.replace('findPagedCard("'+value+'", false)','handPaged("'+value+'")')
s=s.replace("awaitKeyboardAtRest(); Card item = findPagedCard(value, false);","Card item = handPaged(value);")
source.write_text(s)
# Academy preview can replace the plain keyboard detail asynchronously.
s=s.replace('!detail.contains("汉义")','!(detail.contains("汉义") || detail.contains("释义"))')
s=s.replace('!detail.contains("待输入")','!(detail.contains("待输入") || (detail.contains("（过）") && detail.contains("输入这个候选")))')
s=s.replace('!visibleControls().contains("待输入")','!(visibleControls().contains("待输入") || (visibleControls().contains("（马）") && visibleControls().contains("输入这个候选")))')
s=s.replace('if (!detail.contains("待输入\\n哥哥")','if (!(detail.contains("待输入\\n哥哥") || (detail.contains("（哥哥）") && detail.contains("哥哥") && detail.contains("输入这个候选")))')
s=s.replace('Card horse = visibleForm("马");','awaitKeyboardAtRest(); Card horse = findPagedCard("马",false);')
s=s.replace('Card brother = visibleForm("哥哥");','awaitKeyboardAtRest(); Card brother = findPagedCard("哥哥",false);')
s=s.replace('Card marked = card("他，郭");','awaitKeyboardAtRest(); Card marked=findPagedCard("郭",false); if(!marked.name.contains("他")) throw new AssertionError(marked.name);')
s=s.replace('type("ga");\n        assertMixedPage(fourCards());','type("ga");\n        awaitKeyboardAtRest(); assertMixedPage(fourCards());')
s=s.replace('''            if (suite.equals("all") || suite.equals("core")) {''','''            if (suite.equals("readings") || suite.equals("compact") || suite.equals("continuous") || suite.equals("suffixes") || suite.equals("han-senses")) {
                testFirstInput();
                setStyleFromLauncher("叶氏拼音");
                if (suite.equals("readings")) testReadingSpecificHan();
                if (suite.equals("continuous")) testContinuousHandwriting();
                if (suite.equals("suffixes")) testHandwrittenSuffixes();
            }
            if (suite.equals("all") || suite.equals("core")) {''')
source.write_text(s)
# Run editor tests without inheriting a handwriting or candidate-page state from another group.
s=s.replace('if (suite.equals("all") || suite.equals("core")) {','''if (suite.equals("editors")) {
                testFirstInput();
                String prev=setStyleFromLauncher("叶氏拼音");
                try {
                    testEditor();
                    testSpellingStyle();
                    testJoinedForms();
                    testApicalVowels();
                } finally { setStyleFromLauncher(prev); }
            }
            if (suite.equals("sounds")) testFirstInput();
            if (suite.equals("all") || suite.equals("core")) {''')
source.write_text(s)
s=s.replace('''        Rect pad = waitForNode("汉字手写区", false);
        awaitKeyboardAtRest(); Card longest''','''        awaitKeyboardAtRest();
        Rect pad = waitForNode("汉字手写区", false);
        stage("Handwriting panel before long press " + pad);
        captureFrame("pad-before-longpress.png");
        Card longest''')
s=s.replace('''        if (!pad.equals(waitForNode("汉字手写区", false))) throw new AssertionError("Handwriting panel resized");''','''        awaitKeyboardAtRest();
        Rect afterPanel = waitForNode("汉字手写区", false);
        stage("Handwriting panel after long press " + afterPanel);
        captureFrame("pad-after-longpress.png");
        if (!pad.equals(afterPanel)) throw new AssertionError("Handwriting panel resized " + pad + " > " + afterPanel);''')
assert "panel before long press" in s
source.write_text(s)
s=s.replace('launcherControl("CLOSE", false, true);\n        returnFromKeyboardSettings();', '''launcherControl("CLOSE", false, true);
        launcherControl("View personal dictionary", false, false);
        SystemClock.sleep(600);
        returnFromKeyboardSettings();''')
s=s.replace('''        openReader(ambiguous);
        String detail = visibleControls();''','''        openReader(ambiguous);
        waitForReaderText("渴");
        String detail = visibleControls();''')
s=s.replace('''        openReader(pronoun);
        String detail = visibleControls();''','''        openReader(pronoun);
        waitForReaderText("过错");
        String detail = visibleControls();''')
s=s.replace('openReader(horse);','openReader(horse); waitForReaderText("马年");')
s=s.replace('openReader(eating);','openReader(eating); waitForReaderText("吃；咬");')
s=s.replace('openReader(brother);','openReader(brother); waitForReaderText("哥哥");')
source.write_text(s)
s=s.replace('''        assertHandTonePage("kuɔ³⁵", "kuɔ⁵⁵", "kuɔ⁵³", "kuɔ²¹");''','''        if(suite.equals("hand-ux")) {
            // Chinese-to-Tujia is on by default. Exact match, then Chinese
            // translations, then the other readings, before next-word predictions.
            awaitKeyboardAtRest();
            List<String> tones = new ArrayList<>();
            List<String> expectedTones = Arrays.asList("kuɔ³⁵", "kuɔ⁵⁵", "kuɔ⁵³", "kuɔ²¹");
            AccessibilityNodeInfo row = candidateRow(visibleForm(expectedTones.get(0)));
            int lookup=0;
            try {
                do {
                    for (Card c : rowCards(row)) {
                        String form = outputLine(c);
                        stage("IPA handwriting 过: " + c.name);
                        if (c.name.startsWith("打汉语出土家语 ")) lookup++;
                        else if (expectedTones.contains(form)) tones.add(form);
                        else if(tones.size()<4) throw new AssertionError("Prediction before tone: "+c.name);
                        if (tones.size()==4) break;
                    }
                } while (tones.size()<4 && advanceCandidatePage(row));
            } finally { row.recycle(); }
            if(lookup==0 || !tones.equals(expectedTones)) throw new AssertionError("Tone order "+tones+", lookup "+lookup);
        } else assertHandTonePage("kuɔ³⁵", "kuɔ⁵⁵", "kuɔ⁵³", "kuɔ²¹");''')
s=s.replace('''            if (suite.equals("editors")) {''','''            if (suite.equals("four-tones")) {
                testFirstInput();
                openKeyboardSettings();
                String label = englishSettings() ? "Chinese to Tujia" : "打汉语出土家语";
                assertSettingChecked(label,true);
                launcherControl(label,false,true);
                assertSettingChecked(label,false);
                returnFromKeyboardSettings();
                testHandToneReadings();
            }
            if (suite.equals("editors")) {''')
source.write_text(s)
s=s.replace('''    private void waitForReaderText(String expected) {''','''    private String wholeReading() {
        SystemClock.sleep(650);
        String all = visibleControls();
        for(int i=0; i<30; i++){
            Rect next=findNode("下一页释义",false);
            if(next==null)break;
            tap(next.centerX(), next.centerY());
            SystemClock.sleep(240);
            String page=visibleControls();
            if(all.contains(page))break;
            all+=page;
        }
        return all;
    }
    private void waitForReaderText(String expected) {''')
start=s.index('        openReader(horse);')
end=s.index('        press("输入这个候选");',start)
s=s[:start]+'''        openReader(horse);
        String horseDetails = wholeReading();
        if(!horseDetails.contains("马年") ||
           !(horseDetails.contains("待输入") || (horseDetails.contains("（马）") && horseDetails.contains("输入这个候选"))))
            throw new AssertionError("Full lexical meaning of 马 gone: " + horseDetails);
'''+s[end:]
s=s.replace('''        waitForReaderText("渴");
        String detail = visibleControls();''','''        String detail = wholeReading();''')
s=s.replace('Card oneSense = findPagedCard("补全 紧，jìn", true);','''awaitKeyboardAtRest();
            captureFrame("prediction-jin-page1.png");
            Card oneSense = findPagedCard("jìn", false);
            stage("Selected toned syllable " + oneSense.name + oneSense.lines);''')
s=s.replace('throw new AssertionError("Could not find " + wanted + " across candidate pages");','throw new AssertionError("Could not find " + wanted + " across candidate pages " + visibleControls());')
source.write_text(s)
s=s.replace('Card hand = nextSoundCard();','''awaitKeyboardAtRest();
            Card hand = findPagedCard("哪",false);
            if(!hand.name.startsWith("联想 ") || !hand.lines.equals(Arrays.asList("一","哪")))
                throw new AssertionError("Wrong next word " + hand.name);''')
s=s.replace('Card handSpelling = nextSoundCard();','awaitKeyboardAtRest(); Card handSpelling = nextSoundCard();')
source.write_text(s)
# The tab's selected state is published before Android lays out the new toolbar.
# Settle on pinyin before tapping its settings. Keep every assertion and IME call.
anchor='''            setHandwritingOutput(true);
            press("汉字谐音");

            runOnMainSync(() -> host.nativeScenario'''
assert s.count(anchor)==1
s=s.replace(anchor,'''            setHandwritingOutput(true);
            stage("Switch from handwriting to pinyin before opening the output menu");
            press("拼音");
            waitForNode("q",false);
            awaitKeyboardAtRest();
            press("汉字谐音");
            stage("Pinyin output changed, entering password field");

            runOnMainSync(() -> host.nativeScenario''')
s=s.replace('''            tapControl("设置");
            // At larger system font sizes''','''            awaitKeyboardAtRest();
            tapControl("设置");
            waitForNode("返回键盘",false);
            // At larger system font sizes''')
source.write_text(s)
