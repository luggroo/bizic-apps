#!/usr/bin/env python3
"""Patch only the disposable instrumented APK, run from keyboard/."""
from pathlib import Path
import subprocess,sys
p=Path('device-test/src/biz/tujia/ime/e2e/KeyboardTest.java')
s=p.read_text()
if 'private void qaAuditStep(' in s:
    print("Device fixture already prepared")
    sys.exit()
if 'private void qaCompactUi()' not in s:
    subprocess.run([sys.executable,'qa/compact-prefix-prepare-ui.py'],check=True)
    s=p.read_text()
def once(x):
    assert s.count(x)==1,x
    return s.index(x)
beg=once('    private void qaCompactUi() throws Exception {')
end=once('    private void testFirstInput() {')
warm=once('            String[][] modes={')
warm_end=once('            stage("QA compact: all warm blocks')
assert beg<warm<warm_end<end
warm_body=s[warm:warm_end].replace('qaMem("warm-','qaAuditSample("warm-')
body=r"""
    private void qaAuditSample(String step) throws Exception {
        SystemClock.sleep(500);
        qaMem(step);
        qaEmit(new org.json.JSONObject().put("kind","sample").put("step",step)
                .put("uptime_ms",SystemClock.uptimeMillis()).put("editor",qaHostDraft()));
    }
    private void qaAuditStep(String name) throws Exception {
        stage("QA staged memory: "+name);
        qaAuditSample(name+"-before");
        String command="am broadcast --receiver-foreground -a biz.tujia.ime.QA_STEP -p "
            +IME_PACKAGE+" --es stage "+name;
        long start=SystemClock.elapsedRealtime();
        String reply;
        try (java.io.InputStream in=new android.os.ParcelFileDescriptor.AutoCloseInputStream(
                      ui.executeShellCommand(command));
             java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream()) {
            byte[] data=new byte[2048];
            for(int n;(n=in.read(data))!=-1;)out.write(data,0,n);
            reply=out.toString("UTF-8");
        }
        qaEmit(new org.json.JSONObject().put("kind","broadcast").put("step",name)
                .put("reply",reply).put("ms",SystemClock.elapsedRealtime()-start));
        if (!reply.contains("result=42")) {
            qaAuditSample(name+"-failed");
            throw new AssertionError("IME did not acknowledge stage "+name+": "+reply);
        }
        qaAuditSample(name+"-after");
    }
    private void qaAuditType(String step) throws Exception {
        for(String q:new String[]{"ga","ma","guo","bizika","shi"}) {
            expectText(host.first,"");
            type(q);
            List<Card> cards=qaStablePage(q,null,7000);
            qaSnapshot("staged-"+step,q,0,cards);
            if(q.equals("ga")) {
                if(!qaHasForm(cards,"架"))throw new AssertionError("Missing ga -> 架 at "+step+": "+qaSignature(cards));
                qaAuditSample(step+"-ga");
            }
            qaErase(q);
        }
        qaAuditSample(step+"-typed");
    }
    private void qaAuditWarm() throws Exception {
        // Replay exactly the existing Han, Ye and marked blocks, page turns, commits and hides.
""" +warm_body + r"""
    }
    private void qaAuditHand() throws Exception {
        stage("QA staged memory: hand panel without pen strokes");
        qaAuditSample("hand-before");
        press("手写");
        setHandwritingOutput(true);
        awaitKeyboardAtRest();
        Rect pad=waitForNode("汉字手写区",false);
        qaAuditSample("hand-open");
        stage("QA staged memory: recognize 三 by real touch");
        long began=SystemClock.elapsedRealtime();
        drawThree(pad);
        expectText(host.first,"三",45000);
        qaEmit(new org.json.JSONObject().put("kind","recognition").put("form",qaHostDraft())
                 .put("ms",SystemClock.elapsedRealtime()-began));
        qaAuditSample("hand-recognized");
        captureFrame("compact-hand-recognized.png");
        press("拼音");
        awaitKeyboardAtRest();
        qaAuditSample("hand-return");
    }
    private void qaAuditOptionalFailure(String where,Throwable issue) throws Exception {
        stage("QA staged memory: optional "+where+" failed: "+issue);
        qaEmit(new org.json.JSONObject().put("kind","optional-error").put("step",where)
                .put("error",String.valueOf(issue)).put("editor",qaHostDraft()));
        try { qaAuditSample(where+"-failed"); } catch (Throwable ignored) { }
    }
    private void qaCompactUi() throws Exception {
        java.io.File log=new java.io.File(getTargetContext().getExternalFilesDir(null),"compact-ui.jsonl");
        try(java.io.PrintWriter writer=new java.io.PrintWriter(new java.io.OutputStreamWriter(
                new java.io.FileOutputStream(log),java.nio.charset.StandardCharsets.UTF_8))) {
            qaUiLog=writer;
            stage("QA staged memory: no dictionary, visible IME, no typed keys");
            openPredictionKeyboard();
            press("汉字谐音");
            expectText(host.first,"");
            waitForNode("隐藏键盘",false);
            qaAuditSample("baseline");
            captureFrame("compact-empty.png");
            for(String step:new String[]{"verb","ipa","tones","lib","core"}) qaAuditStep(step);
            for(String step:new String[]{"exact","complete","predict","reverse"}) {
                qaAuditStep(step);
                qaAuditType(step);
            }
            stage("QA staged memory: Chinese reverse lookup");
            type("zhongguo");
            List<Card> reverse=qaStablePage("zhongguo",null,9000);
            qaSnapshot("staged-reverse","zhongguo",0,reverse);
            boolean translated=false;
            for(Card c:reverse) if(c.name.contains("打汉语出土家语") && c.name.contains("中国")) translated=true;
            qaEmit(new org.json.JSONObject().put("kind","reverse-witness").put("matched",translated));
            qaAuditSample("reverse-zhongguo");
            qaErase("zhongguo");
            qaCommitGa();
            awaitKeyboardAtRest();
            qaAuditSample("full-commit");
            qaErase("架");
            try {qaAuditWarm();} catch(Throwable issue){ qaAuditOptionalFailure("warm",issue); }
            expectText(host.first,"");
            qaAuditSample("full-rest");
            captureFrame("compact-full-ui.png");
            if (!new java.io.File(getTargetContext().getExternalFilesDir(null),"skip-hand").exists())
            try { qaAuditHand(); }
            catch (Throwable issue) { qaAuditOptionalFailure("hand",issue); }
            try {
                if (findNode("隐藏键盘",false)!=null) press("隐藏键盘");
                waitAbsent("隐藏键盘");
                ui.waitForIdle(300,5000);
                qaAuditSample("hand-hidden");
            } catch (Throwable issue) {qaAuditOptionalFailure("hide",issue);}
            stage("QA staged memory complete");
            qaEmit(new org.json.JSONObject().put("kind","done"));
        } finally { qaUiLog=null; }
    }

"""
s=s[:beg]+body+s[end:]
assert s.count('private void qaAuditStep(')==1 and s.count('private void qaCompactUi()')==1
p.write_text(s)
print('Staged memory fixture prepared')
