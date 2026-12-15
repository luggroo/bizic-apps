package biz.tujia.ime;

/** Bounded, immutable hint for suggestions. Never authorizes an editor mutation. */
final class IpaContext {
    static final int WINDOW = IpaKeyboard.MAX_VERBATIM_PREFIX + 1;
    private final String before, after;
    private final int cursor;

    private IpaContext(int cursor, String before, String after) {
        this.cursor = cursor;
        this.before = before.length() > WINDOW ? before.substring(before.length() - WINDOW) : before;
        this.after = after;
    }

    static IpaContext from(int cursor, CharSequence before, CharSequence after) {
        if (before == null || after == null) return null;
        return new IpaContext(cursor, before.toString(), after.length() == 0 ? "" : after.subSequence(0, 1).toString());
    }

    String prefix() {
        // After a deletion the left edge may be inside a longer word.
        if (cursor > before.length() && before.length() < WINDOW) return null;
        return IpaKeyboard.candidatePrefix(before, after);
    }

    boolean at(int position) {
        return position >= 0 && cursor == position && before.length() == Math.min(cursor, WINDOW);
    }

    IpaContext append(int position, CharSequence text) {
        return at(position) ? new IpaContext(cursor + text.length(), before + text, after) : null;
    }

    IpaContext remove(int position, CharSequence observed, int count) {
        if (!at(position) || count > before.length() || !before.endsWith(observed.toString())) return null;
        int next = cursor - count;
        // A truncated window cannot grow back to the left without a new read.
        if (next > before.length() - count) return null;
        return new IpaContext(next, before.substring(0, before.length() - count), after);
    }

    /**
     * A short-lived cursor anchor, separate from the asynchronous match result.
     * Consume one BMP character per tap. Never extend the deadline on deletion
     * or advance into a prior word, a surrogate pair or a grouped Han form.
     */
    static final class Recent {
        private int end = -1;
        private long deadline;
        private String word = "";

        void clear() {
            end = -1;
            word = "";
        }

        void typed(int position, CharSequence text, IpaContext context, long now) {
            String previous = end == position && now < deadline ? word : "";
            clear();
            if (position < 0 || text.length() == 0) return;
            int next = position + text.length();
            String prefix = context != null && context.at(next) ? context.prefix()
                    : IpaKeyboard.candidatePrefix(previous + text, "");
            if (prefix == null || prefix.isEmpty()) return;
            word = prefix;
            end = next;
            deadline = now + 1000;
        }

        String take(int position, long now) {
            if (position != end || now >= deadline || word.isEmpty()
                    || Character.isSurrogate(word.charAt(word.length() - 1))) {
                clear();
                return null;
            }
            String result = word.substring(word.length() - 1);
            word = word.substring(0, word.length() - 1);
            end--;
            return result;
        }
    }

    /** Scoped to one input session. A timeout also counts as a slow read. */
    static final class Speed {
        static final int SLOW_MS = 200;
        private long slowUntil;

        void observe(long now, long millis) {
            if (millis >= SLOW_MS) slowUntil = now + 10_000;
        }

        boolean slow(long now) { return now < slowUntil; }
    }
}
