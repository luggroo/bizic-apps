package biz.tujia.ime;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;

/** Decodes an APK-only compact preview into the original signed-data representation. */
final class CandidatePreviewDecoder {
    @FunctionalInterface
    interface Lookup {
        String[] fields(String nativeId);
    }

    /** Only a compact record needs the native index; legacy records are independent. */
    static final class NeedsLexicon extends IOException {
        NeedsLexicon() { super("Candidate preview requires the native lexicon"); }
    }

    private static String string(JSONArray array, int index) throws JSONException {
        Object value = array.opt(index);
        if (!(value instanceof String)) throw new JSONException("Invalid candidate preview string");
        return (String) value;
    }

    private static JSONArray compact(String nativeId, String canonicalId, String ipa, Lookup lookup)
            throws JSONException, NeedsLexicon {
        if (nativeId.isEmpty()) throw new JSONException("Missing native candidate ID");
        if (lookup == null) throw new NeedsLexicon();
        String[] fields = lookup.fields(nativeId);
        if (fields == null || fields.length != 4) throw new JSONException("Missing native candidate preview");
        for (String field : fields) {
            if (field == null) throw new JSONException("Invalid native candidate preview");
        }
        return new JSONArray().put(canonicalId).put(fields[0]).put(fields[1]).put(ipa)
                .put(fields[2]).put(fields[3]);
    }

    private static JSONArray option(JSONArray array, Lookup lookup) throws JSONException, NeedsLexicon {
        if (array == null) throw new JSONException("Invalid candidate preview option");
        if (array.length() == 3)
            return compact(string(array, 0), string(array, 1), string(array, 2), lookup);
        if (array.length() != 6) throw new JSONException("Invalid candidate preview option length");
        // The embedded fallback is a complete legacy record, including any
        // source-specific IPA or spelling which does not match the native entry.
        for (int i = 0; i < 6; i++) string(array, i);
        return array;
    }

    static JSONArray decode(String key, Object value, Lookup lookup) throws JSONException, NeedsLexicon {
        if (value == null || value == JSONObject.NULL) return null;
        boolean form = key.startsWith("form:"), ipa = key.startsWith("ipa:");
        if (value instanceof JSONArray) {
            JSONArray array = (JSONArray) value;
            if (!form && !ipa) {
                if (array.length() == 2)
                    return compact(key, string(array, 0), string(array, 1), lookup);
                if (array.length() != 6) throw new JSONException("Invalid direct candidate preview");
                for (int i = 0; i < 6; i++) string(array, i);
            }
            // Signed data archives use the existing six-field records,
            // arrays of form alternatives, or IPA record + alternative arrays.
            return array;
        }
        if (!(value instanceof JSONObject) || (!form && !ipa))
            throw new JSONException("Invalid candidate preview");
        JSONObject group = (JSONObject) value;
        JSONArray options = group.optJSONArray("v2");
        if (group.length() != 1 || options == null || options.length() == 0)
            throw new JSONException("Invalid compact candidate preview group");
        JSONArray result = new JSONArray();
        for (int i = 0; i < options.length(); ++i) {
            JSONArray row = option(options.optJSONArray(i), lookup);
            if (ipa && i == 0) {
                // Preserve the older flattened first record, followed by
                // any additional complete records in the original order.
                for (int j = 0; j < 6; ++j) result.put(row.opt(j));
            } else result.put(row);
        }
        return result;
    }

    private CandidatePreviewDecoder() {}
}
