#!/usr/bin/env python3
"""Patch the disposable installed-device fixture, never the production APK."""
from pathlib import Path

source = Path(__file__).resolve().parent.parent / "device-test/src/biz/tujia/ime/e2e/KeyboardTest.java"
s = source.read_text()
anchor = '            if (suite.equals("setup-guide")) testSetupGuide();'
assert s.count(anchor) == 1
s = s.replace(anchor, '''            if (suite.equals("qa-cold")) qaCold(false);
            if (suite.equals("qa-cold-restart")) qaCold(true);
            if (suite.equals("qa-edge")) qaEdge();
            if (suite.equals("qa-memory")) qaMemory();
            if (suite.equals("host") || suite.equals("window") || suite.equals("hand-landscape"))
                testFirstInput();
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
        stage("QA same-editor cursor and input restart, repeated old selection, backspace");
        testDelayedSelection();
        captureFrame("qa-edge-caret.png");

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
        stage("QA punctuation and native editing");
        testPunctuation();
        captureFrame("qa-edge-punctuation.png");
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
source.write_text(s)
print("Comprehensive fixture extensions installed in isolated checkout.")
