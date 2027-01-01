"""Extra instrumentation on the disposable keyboard QA fixture after compact-prefix-prepare-ui.py."""
from pathlib import Path
p=Path("device-test/src/biz/tujia/ime/e2e/KeyboardTest.java")
s=p.read_text()
def patch(before,after):
    global s
    assert s.count(before)==1,before
    s=s.replace(before,after)
patch("    private boolean freshInstall;","    private boolean freshInstall;\n    private boolean qaFull;")
a='        freshInstall = args != null && "true".equals(args.getString("freshInstall"));'
patch(a,a+'\n        qaFull = args != null && "true".equals(args.getString("qaFull"));')
patch("    static final class Card {","    static final class Card {\n        int qaOrdinal = -1;")
patch("                        if (card != null && !card.bounds.isEmpty()) cards.add(card);",
      "                        if (card != null && !card.bounds.isEmpty()) { card.qaOrdinal=i; cards.add(card); }")
a="    private List<Card> qaCardsNow() {"
patch(a,r"""
    private org.json.JSONArray qaCoords(List<Card> cards) {
        org.json.JSONArray list=new org.json.JSONArray();
        if (cards!=null) for (Card c:cards) list.put(new org.json.JSONArray()
            .put(c.qaOrdinal).put(c.bounds.left).put(c.bounds.top).put(c.bounds.right).put(c.bounds.bottom));
        return list;
    }
    private void qaShot(String name) {
        if (!captureFrame(name)) {
            SystemClock.sleep(120);
            if (!captureFrame(name)) throw new AssertionError("Cannot capture "+name);
        }
    }
    // Stability requires matching contents, row traversal order and screen bounds.
    // Seed from the first read, but always repeat the read after the dwell.
    private List<Card> qaSettled(String draft,List<Card> first) throws Exception {
        long deadline=SystemClock.uptimeMillis()+6000;
        List<Card> row=first;
        String last=null;
        long since=0;
        while (SystemClock.uptimeMillis()<deadline) {
            if (row!=null && qaHostDraft().equals(draft)) {
                String current=qaSignature(row)+qaCoords(row).toString();
                if (!current.equals(last)) {
                    last=current;since=SystemClock.uptimeMillis();
                } else if (SystemClock.uptimeMillis()-since>=80) return row;
            } else { last=null; since=0; }
            SystemClock.sleep(28);
            row=qaCardsNow();
        }
        throw new AssertionError("Unstable card order or bounds for "+draft);
    }
""" +a)
patch('        result.put("cards",qaArray(cards));','        result.put("cards",qaArray(cards));\n        result.put("coords",qaCoords(cards));')
patch('        event.put("state",state);',r'''        event.put("state",state);
        event.put("down_ns",downNs);
        event.put("up_ns",upNs);
        event.put("first_coords",qaCoords(visible));
        if (visibleNs!=null) event.put("first_ns",visibleNs);
        if (!cold || requiredForm!=null) {
            List<Card> settled=qaSettled(draft,visible);
            event.put("stable_ns",SystemClock.elapsedRealtimeNanos());
            event.put("cards_stable",qaArray(settled));
            event.put("stable_coords",qaCoords(settled));
        }
''')
patch('        if (query.equals("ga") || query.equals("jiexie"))\n            captureFrame("compact-"+mode+"-"+query+".png");','')
patch("        if (pageProbe) {",r'''        if (query.equals("ga") || query.equals("jiexie") || query.equals("bangricai") ||
                query.equals("marmardi") || query.equals("zhong") || query.equals("shi")
                || query.equals("mangmang")) {
            qaShot("compact-"+mode+"-"+query+".png");
        }
        if (pageProbe) {''')
patch('                qaSnapshot(mode,query,page+1,cards);',r'''                qaSnapshot(mode,query,page+1,cards);
                if (page==0 && query.equals("ga")) qaShot("compact-"+mode+"-ga-page2.png");''')
patch('            qaTypeKey("han","ga",0,true,null);',r'''            android.content.res.Resources res=host.getResources();
            android.util.DisplayMetrics dm=res.getDisplayMetrics();
            org.json.JSONObject info=new org.json.JSONObject().put("kind","configuration")
                .put("font_scale",(double)res.getConfiguration().fontScale)
                .put("width_px",dm.widthPixels).put("height_px",dm.heightPixels)
                .put("density_dpi",dm.densityDpi).put("full",qaFull);
            qaEmit(info);
            qaTypeKey("han","ga",0,true,null);''')
patch('            captureFrame("compact-cold-candidate.png");','            qaShot("compact-cold-candidate.png");')
patch('            String[][] modes={','            String[][] modes=qaFull ? new String[][] {')
a='            };\n            for (int block=0;block<modes.length;block++) {'
patch(a,r'''            } : new String[][] {
                {"han","汉字谐音","ga","bangricai","marmardi","jiexie","shi","zhong","zzzy"},
                {"ye","叶氏拼音","ga","jiexie","bangricai","mangmang"},
                {"marked","调号拼音","ga","jiexie","bangricai","mangmang"}
            };
            for (int block=0;block<modes.length;block++) {''')
patch('                    qaQuery(list[0],q,q.equals("ga") || q.equals("guo") || q.equals("jiexie"));',
      '                    qaQuery(list[0],q,q.equals("ga") || (qaFull && (q.equals("guo") || q.equals("jiexie"))));')
patch('        } finally { qaUiLog=null; }',r'''        } catch (Exception | AssertionError problem) {
            captureFrame("failure.png");
            throw problem;
        } finally { qaUiLog=null; }''')
p.write_text(s)
print("Ready for timing and geometry QA")
