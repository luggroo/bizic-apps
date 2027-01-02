package biz.tujia.ime;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.concurrent.atomic.AtomicInteger;

public final class CandidatePreviewDecoderTest {
    @FunctionalInterface
    private interface Checked { void run() throws Exception; }

    private static void check(boolean ok, String label) {
        if (!ok) throw new AssertionError(label);
    }

    private static void equal(JSONArray expected, JSONArray actual) {
        check(expected.toString().equals(actual.toString()),
                "Expected " + expected + " but got " + actual);
    }

    private static void reject(Class<? extends Exception> type, Checked action) throws Exception {
        try { action.run(); }
        catch (Exception failure) {
            if (type.isInstance(failure)) return;
            throw failure;
        }
        throw new AssertionError("Expected " + type.getSimpleName());
    }

    private static JSONArray array(String json) throws JSONException { return new JSONArray(json); }
    private static JSONObject object(String json) throws JSONException { return new JSONObject(json); }

    private static final String LEGACY = "[\"dictionary-id\",\"ngá\",\"ngaf\",\"ŋa³⁵\",\"牙\",\"我\"]";
    private static final String FALLBACK = "[\"southern-id\",\"\",\"\",\"ŋa³⁵\",\"\",\"我\"]";

    public static void main(String[] args) throws Exception {
        AtomicInteger calls = new AtomicInteger();
        CandidatePreviewDecoder.Lookup lookup = id -> {
            calls.incrementAndGet();
            return id.equals("native-id") ? new String[]{"ngá", "ngaf", "牙", "我"} : null;
        };
        JSONArray legacy = array(LEGACY), fallback = array(FALLBACK);
        check(CandidatePreviewDecoder.decode("native-id", legacy, null) == legacy, "Legacy direct record");
        JSONArray oldForm = new JSONArray().put(legacy).put(fallback);
        check(CandidatePreviewDecoder.decode("form:ngaf", oldForm, null) == oldForm, "Legacy form group");
        JSONArray oldIpa = array(LEGACY).put(fallback);
        check(CandidatePreviewDecoder.decode("ipa:ŋa³⁵:我", oldIpa, null) == oldIpa, "Legacy IPA group");
        check(CandidatePreviewDecoder.decode("no-record", null, null) == null, "Absent key");
        check(calls.get() == 0, "Legacy path must not use the native index");

        JSONArray compact = array("[\"dictionary-id\",\"ŋa³⁵\"]");
        equal(legacy, CandidatePreviewDecoder.decode("native-id", compact, lookup));
        equal(array("[\"\",\"ngá\",\"ngaf\",\"\",\"牙\",\"我\"]"),
                CandidatePreviewDecoder.decode("native-id", array("[\"\",\"\"]"), lookup));

        // Form options are always nested; IPA starts with the flattened first
        // six fields. Fallback records and repeated IDs are preserved in order.
        JSONObject mixed = object("{\"v2\":[[\"native-id\",\"dictionary-id\",\"ŋa³⁵\"]," + FALLBACK + "]}");
        equal(oldForm, CandidatePreviewDecoder.decode("form:ngaf", mixed, lookup));
        equal(oldIpa, CandidatePreviewDecoder.decode("ipa:ŋa³⁵:我", mixed, lookup));
        JSONObject reversed = object("{\"v2\":[" + FALLBACK + ",[\"native-id\",\"dictionary-id\",\"ŋa³⁵\"]]}");
        equal(new JSONArray().put(fallback).put(legacy), CandidatePreviewDecoder.decode("form:ngaf", reversed, lookup));
        equal(array(FALLBACK).put(legacy), CandidatePreviewDecoder.decode("ipa:ŋa³⁵:我", reversed, lookup));
        JSONObject fallbackOnly = object("{\"v2\":[" + FALLBACK + "]}");
        equal(fallback, CandidatePreviewDecoder.decode("ipa:ŋa³⁵:我", fallbackOnly, null));
        equal(new JSONArray().put(fallback), CandidatePreviewDecoder.decode("form:ngaf", fallbackOnly, null));
        check(calls.get() == 6, "Exactly one native lookup per compact record");

        // A preview before the index is ready can be retried without changing
        // the encoded JSON or using a second dictionary source.
        reject(CandidatePreviewDecoder.NeedsLexicon.class,
                () -> CandidatePreviewDecoder.decode("native-id", compact, null));
        reject(CandidatePreviewDecoder.NeedsLexicon.class,
                () -> CandidatePreviewDecoder.decode("ipa:ŋa³⁵:我", mixed, null));
        equal(legacy, CandidatePreviewDecoder.decode("native-id", compact, lookup));
        equal(oldIpa, CandidatePreviewDecoder.decode("ipa:ŋa³⁵:我", mixed, lookup));

        reject(JSONException.class, () -> CandidatePreviewDecoder.decode("missing", compact, lookup));
        reject(JSONException.class, () -> CandidatePreviewDecoder.decode("native-id", compact, id -> new String[]{"x"}));
        reject(JSONException.class, () -> CandidatePreviewDecoder.decode("native-id", compact, id -> new String[]{"x","y",null,"z"}));
        reject(JSONException.class, () -> CandidatePreviewDecoder.decode("native-id", array("[23,\"x\"]"), lookup));
        reject(JSONException.class, () -> CandidatePreviewDecoder.decode("native-id", array("[\"id\"]"), lookup));
        reject(JSONException.class, () -> CandidatePreviewDecoder.decode("form:foo", object("{\"v2\":[]}"), lookup));
        reject(JSONException.class, () -> CandidatePreviewDecoder.decode("ipa:foo", object("{\"v2\":[[\"\",\"id\",\"ipa\"]]}"), lookup));
        reject(JSONException.class, () -> CandidatePreviewDecoder.decode("form:foo", object("{\"v2\":[[1,2,3,4,5,6]]}"), lookup));
        reject(JSONException.class, () -> CandidatePreviewDecoder.decode("native-id", mixed, lookup));
        reject(JSONException.class, () -> CandidatePreviewDecoder.decode("form:foo", object("{\"v2\":[[\"native-id\",\"dictionary-id\",\"ŋa³⁵\"],[\"bad\"]]}"), lookup));

        System.out.println("PASS: candidate preview legacy, compact direct/form/IPA, mixed fallbacks, order, unavailable/invalid native records");
    }
}
