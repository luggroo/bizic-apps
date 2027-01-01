#!/usr/bin/env python3
"""Extend only the disposable device-test fixture for matched prefix-index QA."""
from pathlib import Path
source = Path(__file__).resolve().parent.parent / "device-test/src/biz/tujia/ime/e2e/KeyboardTest.java"
s = source.read_text()
anchor = '            if (suite.equals("setup-guide")) testSetupGuide();'
assert s.count(anchor) == 1, "fixture suite anchor changed"
s = s.replace(anchor, '            if (suite.equals("qa-compact-ui")) qaCompactUi();\n' + anchor, 1)
anchor = '    private void testFirstInput() {'
assert s.count(anchor) == 1, "fixture method anchor changed"
s = s.replace(anchor, '''
    // Only the installed test fixture contains this benchmark. Every spelling
    // character, page turn, erase and candidate commit is a real IME touch.
    private java.io.PrintWriter qaUiLog;
    private void qaEmit(org.json.JSONObject data) {
        qaUiLog.println(data.toString());
        qaUiLog.flush();
    }
    private String qaHostDraft() {
        AtomicReference<String> text = new AtomicReference<>();
        runOnMainSync(() -> text.set(host.first.getText().toString()));
        return text.get();
    }
    private List<Card> qaCardsNow() {
        // Reuse the existing accessibility root only while its source really
        // is our active IME; never measure Gboard or the host as a candidate.
        if (findNode("隐藏键盘", false) == null || imeRoot == null) return null;
        for (AccessibilityNodeInfo row : imeRoot.findAccessibilityNodeInfosByViewId(IME_PACKAGE + ":id/candidate_row")) {
            try {
                if (!row.refresh() || !row.isVisibleToUser()) continue;
                List<Card> cards = new ArrayList<>();
                for (int i = 0; i < row.getChildCount(); ++i) {
                    AccessibilityNodeInfo child = row.getChild(i);
                    if (child == null) continue;
                    try {
                        Card card = readCard(child);
                        if (card != null && !card.bounds.isEmpty()) cards.add(card);
                    } finally { child.recycle(); }
                }
                Collections.sort(cards, (a,b) -> {
                    int y = Integer.compare(a.bounds.top,b.bounds.top);
                    return y != 0 ? y : Integer.compare(a.bounds.left,b.bounds.left);
                });
                return cards;
            } finally { row.recycle(); }
        }
        return null;
    }
    private org.json.JSONArray qaArray(List<Card> cards) throws Exception {
        org.json.JSONArray list = new org.json.JSONArray();
        if (cards == null) return list;
        for (Card card : cards) {
            org.json.JSONObject item = new org.json.JSONObject();
            item.put("name",card.name);
            org.json.JSONArray lines = new org.json.JSONArray();
            for (String line : card.lines) lines.put(line);
            item.put("lines",lines);
            list.put(item);
        }
        return list;
    }
    private String qaSignature(List<Card> cards) throws Exception {
        return cards == null ? null : qaArray(cards).toString();
    }
    private boolean qaHasForm(List<Card> cards, String form) {
        if (cards != null) for (Card item : cards)
            if (!item.lines.isEmpty() && form.equals(outputLine(item))) return true;
        return false;
    }
    private List<Card> qaStablePage(String draft, String witness, long timeout) throws Exception {
        long deadline = SystemClock.uptimeMillis() + timeout;
        String previous = null;
        long stableSince = 0;
        do {
            List<Card> cards = qaCardsNow();
            if (cards != null && qaHostDraft().equals(draft) &&
                    (witness == null || qaHasForm(cards,witness))) {
                String signature = qaSignature(cards);
                long now = SystemClock.uptimeMillis();
                if (signature.equals(previous)) {
                    if (now - stableSince >= 90) return cards;
                } else { previous = signature; stableSince = now; }
            } else { previous = null; stableSince = 0; }
            SystemClock.sleep(15);
        } while (SystemClock.uptimeMillis() < deadline);
        throw new AssertionError("No stable candidate row for draft "+draft+
                ", witness="+witness+"; editor="+qaHostDraft()+"; controls="+visibleControls());
    }
    private void qaSnapshot(String mode, String query, int page, List<Card> cards) throws Exception {
        org.json.JSONObject result = new org.json.JSONObject();
        result.put("kind","snapshot");
        result.put("mode",mode);
        result.put("query",query);
        result.put("page",page);
        result.put("cards",qaArray(cards));
        qaEmit(result);
    }
    private void qaMem(String name) throws Exception {
        java.io.File file = new java.io.File(getTargetContext().getExternalFilesDir(null),
            "compact-mem-"+name+".txt");
        try (java.io.InputStream input = new android.os.ParcelFileDescriptor.AutoCloseInputStream(
                     ui.executeShellCommand("dumpsys meminfo --package " + IME_PACKAGE));
             java.io.OutputStream output = new java.io.FileOutputStream(file)) {
            byte[] buffer = new byte[8192];
            for (int n; (n = input.read(buffer)) != -1;) output.write(buffer,0,n);
        }
    }
    // Timer uses real Android monotonic time. Resolve touch bounds BEFORE
    // timing. A newly exposed visible candidate card in accessibility is the
    // endpoint, not the native search callback or a fixed arbitrary sleep.
    private void qaTypeKey(String mode, String query, int index, boolean cold, String requiredForm) throws Exception {
        String draft = query.substring(0,index+1);
        Rect key = waitForNode(query.substring(index,index+1),false);
        String old = qaSignature(qaCardsNow());
        long eventStart = SystemClock.uptimeMillis();
        long downNs = SystemClock.elapsedRealtimeNanos();
        inject(eventStart, MotionEvent.ACTION_DOWN, key.centerX(), key.centerY());
        SystemClock.sleep(30);
        long upNs = SystemClock.elapsedRealtimeNanos();
        inject(eventStart, MotionEvent.ACTION_UP, key.centerX(), key.centerY());
        long deadline = SystemClock.uptimeMillis() + (requiredForm != null ? 90000 : 2000);
        long textSeen = 0;
        Long visibleNs = null;
        String state = "unobserved";
        List<Card> visible = null;
        do {
            List<Card> cards = qaCardsNow();
            long now = SystemClock.uptimeMillis();
            if (qaHostDraft().equals(draft)) {
                if (textSeen == 0) textSeen = now;
                if (cards != null) {
                    String current = qaSignature(cards);
                    boolean matches = requiredForm == null ? !current.equals(old) && !cards.isEmpty() : qaHasForm(cards,requiredForm);
                    if (matches) {
                        visibleNs = SystemClock.elapsedRealtimeNanos();
                        visible = cards;
                        state = "new-visible";
                        break;
                    }
                    // An unchanged strip or no-match/empty strip has no
                    // observable new candidate endpoint. Keep the event
                    // counted, but do not invent a zero or timeout latency.
                    if (requiredForm == null && (cold || now - textSeen >= 280)) {
                        state = cards.isEmpty() ? "empty" : "unchanged";
                        visible = cards;
                        break;
                    }
                }
                if (cold && requiredForm == null) { state="loading"; break; }
            }
            SystemClock.sleep(10);
        } while (SystemClock.uptimeMillis() < deadline);
        if (!qaHostDraft().equals(draft)) throw new AssertionError("Wrong input in "+mode+"/"+query+
                " index "+index+": editor="+qaHostDraft());
        if (requiredForm != null && visibleNs == null) throw new AssertionError("Cold candidate never appeared: "+draft+
                "; controls="+visibleControls());
        if (visible == null && !cold) throw new AssertionError("Candidate row never visible for "+draft);
        org.json.JSONObject event = new org.json.JSONObject();
        event.put("kind","key");
        event.put("phase",cold?"cold":"warm");
        event.put("mode",mode);
        event.put("query",query);
        event.put("index",index);
        event.put("draft",draft);
        event.put("state",state);
        if (visibleNs != null) {
            event.put("up_to_visible_ms",(visibleNs-upNs)/1000000.0);
            event.put("down_to_visible_ms",(visibleNs-downNs)/1000000.0);
            event.put("cards_at_first_visible",qaArray(visible));
        }
        qaEmit(event);
    }
    private void qaErase(String value) {
        for (int i=value.length()-1;i>=0;--i) {
            press("退格");
            expectText(host.first,value.substring(0,i));
        }
    }
    private List<Card> qaTurnPage(String draft,List<Card> prior,String direction) throws Exception {
        Rect next=findNode(direction,false);
        if (next == null) return null;
        String old=qaSignature(prior);
        tap(next.centerX(),next.centerY());
        long deadline=SystemClock.uptimeMillis()+6000;
        do {
            List<Card> cards=qaCardsNow();
            if (cards != null && !cards.isEmpty() && !qaSignature(cards).equals(old))
                return qaStablePage(draft,null,6000);
            SystemClock.sleep(20);
        } while (SystemClock.uptimeMillis()<deadline);
        throw new AssertionError("Enabled candidate page did not move: "+direction+"; "+draft);
    }
    private void qaQuery(String mode,String query,boolean pageProbe) throws Exception {
        expectText(host.first,"");
        for (int i=0;i<query.length();++i) qaTypeKey(mode,query,i,false,null);
        List<Card> cards=qaStablePage(query,null,6000);
        qaSnapshot(mode,query,0,cards);
        if (pageProbe) {
            int page=0;
            for (;page<2;page++) {
                List<Card> next=qaTurnPage(query,cards,"下一页候选");
                if (next==null) break;
                cards=next;
                qaSnapshot(mode,query,page+1,cards);
            }
            for (int i=0;i<page;i++) {
                List<Card> previous=qaTurnPage(query,cards,"上一页候选");
                if (previous==null) throw new AssertionError("Cannot return candidate page for "+query);
                cards=previous;
            }
        }
        if (query.equals("ga") || query.equals("jiexie"))
            captureFrame("compact-"+mode+"-"+query+".png");
        qaErase(query);
    }
    private void qaCommitGa() throws Exception {
        press("汉字谐音");
        expectText(host.first,"");
        for (int i=0;i<2;i++) qaTypeKey("han","ga",i,false,null);
        List<Card> cards=qaStablePage("ga","架",90000);
        for (Card item:cards) if (!item.lines.isEmpty() && "架".equals(outputLine(item))) {
            tap(item.bounds.centerX(),item.bounds.centerY());
            expectText(host.first,"架");
            return;
        }
        throw new AssertionError("Candidate 架 unavailable after warm query");
    }
    private void qaCompactUi() throws Exception {
        java.io.File log = new java.io.File(getTargetContext().getExternalFilesDir(null),"compact-ui.jsonl");
        try (java.io.PrintWriter writer = new java.io.PrintWriter(
                 new java.io.OutputStreamWriter(new java.io.FileOutputStream(log),
                                                java.nio.charset.StandardCharsets.UTF_8))) {
            qaUiLog=writer;
            stage("QA compact: cold process first candidate");
            long coldStartNs = SystemClock.elapsedRealtimeNanos();
            openPredictionKeyboard();
            press("汉字谐音");
            expectText(host.first,"");
            qaTypeKey("han","ga",0,true,null);
            qaTypeKey("han","ga",1,true,"架");
            qaEmit(new org.json.JSONObject().put("kind","coldStart").put("ms",(SystemClock.elapsedRealtimeNanos()-coldStartNs)/1000000.0));
            List<Card> cold=qaStablePage("ga","架",90000);
            qaSnapshot("cold-han","ga",0,cold);
            captureFrame("compact-cold-candidate.png");
            for (Card card:cold)
                if (!card.lines.isEmpty() && "架".equals(outputLine(card))) {
                    tap(card.bounds.centerX(),card.bounds.centerY()); break;
                }
            expectText(host.first,"架");
            awaitKeyboardAtRest();
            qaMem("cold-active");
            qaErase("架");

            // No personalized words are confirmed while sampling query order.
            // Clear by real backspaces instead of resetting or recreating an
            // editor, so the warm workload measures ordinary typing.
            String[][] modes={
                {"han","汉字谐音","ga","ma","guo","bizika","bangricai","hxif","marmardiexhxif","jiexie","shi","zhong","zzzy"},
                {"ye","叶氏拼音","ga","gaf","jiexie","woxdanx","mangmang","ngafyer","pifpav","bizika"},
                {"marked","调号拼音","ma","ga","jiexie","bizika","ngaf","wodan","mangmang","aix"}
            };
            for (int block=0;block<modes.length;block++) {
                String[] list=modes[block];
                stage("QA compact: warm queries block="+list[0]);
                press(list[1]);
                for (int i=2;i<list.length;i++) {
                    String q=list[i];
                    qaQuery(list[0],q,q.equals("ga") || q.equals("guo") || q.equals("jiexie"));
                }
                qaCommitGa();
                awaitKeyboardAtRest();
                qaMem("warm-active-"+block);
                // Clear by touch, hide, and wait for actual input window
                // disappearance before the matched hidden PSS sample.
                qaErase("架");
                press("隐藏键盘");
                waitAbsent("隐藏键盘");
                ui.waitForIdle(300,5000);
                qaMem("warm-hidden-"+block);
                tapField(host.first);
                runOnMainSync(() -> host.getSystemService(InputMethodManager.class).showSoftInput(host.first,InputMethodManager.SHOW_IMPLICIT));
                waitForNode("隐藏键盘",false);
                awaitKeyboardAtRest();
            }
            stage("QA compact: all warm blocks, snapshot pages, commits and hidden samples complete");
        } finally { qaUiLog=null; }
    }

''' + anchor, 1)
source.write_text(s)
print("Standalone compact prefix UI fixture prepared.")
