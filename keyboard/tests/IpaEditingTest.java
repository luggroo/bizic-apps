package biz.tujia.ime;

/** Run with tools/test-core.sh. Neither the cache nor diagnostics need a live Android editor. */
public final class IpaEditingTest {
    public static void main(String[] args) {
        IpaContext c = IpaContext.from(4, "前 /m", " 后");
        check("ma".equals(c.append(4, "a").prefix()), "append to existing word");
        check(c.append(3, "a") == null, "moved cursor");
        check(c.remove(4, "/n", 1) == null, "external edit");
        check(c.append(4, "ã").remove(6, "mã", 1).prefix().equals("ma"), "combining mark");
        check(c.append(4, "a²¹").remove(7, "ma²¹", 1).prefix().equals("ma²"), "tone");
        check(c.append(4, "a ").append(6, "n").prefix().equals("n"), "word boundary");
        check(IpaContext.from(1, "m", "a").append(1, "t").prefix() == null, "mid-word");
        check(IpaContext.from(0, null, "") == null, "timeout");
        String window = new String(new char[IpaContext.WINDOW]).replace('\0', 'a');
        check(IpaContext.from(999, window, "").prefix() == null, "long word");
        check(IpaContext.from(999, window, "").remove(999, "a", 1) == null, "reload truncated context");
        IpaContext.Recent recent = new IpaContext.Recent();
        recent.typed(4, "ana", c.append(4, "ana"), 20);
        for (int i = 7; i > 3; i--) check(recent.take(i, 500) != null, "one tap per letter");
        check(recent.take(3, 600) == null, "never cross into a previous word");
        recent.typed(2, "ma", null, 20);
        check(recent.take(3, 100) == null && recent.take(4, 110) == null, "movement invalidates the anchor");
        recent.typed(1, "a", null, 0);
        recent.typed(2, "²¹", null, 100);
        check("¹".equals(recent.take(4, 1099)) && recent.take(3, 1100) == null, "no timeout extension");
        recent.typed(1, "˻克移˼", null, 0);
        check(recent.take(5, 10) == null, "protect grouped Han");
        recent.typed(1, "😀", null, 0);
        check(recent.take(3, 10) == null, "protect surrogate pairs");
        recent.typed(1, "a", IpaContext.from(2, "ma", "n"), 0);
        check(recent.take(2, 10) == null, "middle of word requires fresh context");
        IpaContext.Speed speed = new IpaContext.Speed();
        speed.observe(500, 199);
        check(!speed.slow(501), "ordinary editor");
        speed.observe(600, 200);
        check(speed.slow(600) && !speed.slow(10600), "recover after slow editor");

        long[] clock = {90000};
        BackspaceTrace log = new BackspaceTrace(() -> clock[0]);
        check(touch(log) == null, "off by default");
        log.start();
        BackspaceTrace.Entry cancelled = touch(log);
        cancelled.cancel();
        BackspaceTrace.Entry tap = touch(log);
        clock[0] += 54;
        tap.release(2);
        tap.callback(0, false);
        tap.read(210);
        tap.request(BackspaceTrace.Request.DELETE, 1);
        tap.result(true);
        tap.finish();
        check(log.touches() == 2 && log.callbacks() == 1 && log.requests() == 1, "one cancelled tap");
        check(log.report().contains("#2 IPA TOUCH +0 down lag=3 +54 up lag=2 +54 callback"), "gesture timing");
        tap.callback(0, true);
        tap.request(BackspaceTrace.Request.KEY_PAIR, 0);
        check(log.touches() == 2 && log.callbacks() == 2 && log.requests() == 2, "keep duplicate callbacks visible");
        log.begin(BackspaceTrace.Source.KEY, BackspaceTrace.Mode.IPA, 2, 3).callback(0, false);
        log.begin(BackspaceTrace.Source.CLICK, BackspaceTrace.Mode.IPA, 0, 0).callback(0, false);
        check(log.touches() == 2 && log.callbacks() == 4 && log.report().contains("repeat=3"), "other sources");
        for (int i = 0; i < BackspaceTrace.LIMIT; i++) touch(log).cancel();
        check(log.touches() == BackspaceTrace.LIMIT && log.requests() == 0, "evict whole entries");
        clock[0] += BackspaceTrace.MINUTES * 60_000L;
        check(touch(log) == null && !log.report().isEmpty(), "stop on expiry, keep report");
        log.start();
        check(log.report().isEmpty(), "new session");
        touch(log);
        log.clear();
        check(log.report().isEmpty() && !log.enabled(), "clear");
        log.start(true);
        clock[0] += BackspaceTrace.MINUTES * 120_000L;
        check(touch(log) != null, "diagnostic build stays active");
        log.stop();
        check(touch(log) == null && log.touches() == 1, "stop without losing report");
        System.out.println("IPA context and backspace diagnostics passed");
    }

    private static BackspaceTrace.Entry touch(BackspaceTrace log) {
        return log.begin(BackspaceTrace.Source.TOUCH, BackspaceTrace.Mode.IPA, 3, 0);
    }

    private static void check(boolean ok, String message) {
        if (!ok) throw new AssertionError(message);
    }
}
