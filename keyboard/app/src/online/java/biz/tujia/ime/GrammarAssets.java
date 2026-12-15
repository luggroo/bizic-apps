package biz.tujia.ime;

import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;

/** Only these packaged declarations can import updated JSON values. */
final class GrammarAssets {
    static String binding(String name) {
        switch (name) {
            case "learning/grammar-reviewed-data.js":
                return "GRAMMAR_YE_FORMS REVIEWED_GRAMMAR GRAMMAR_ANCHORS GRAMMAR_LEGACY_CHAPTERS";
            case "learning/grammar-data.js": return "GRAMMAR_PARTS GRAMMAR_ROWS GRAMMAR_REVIEWED GRAMMAR";
            case "learning/grammar-xiaren-data.js": return "window.GRAMMAR_XIAREN";
            case "learning/grammar-reviewed-i18n.js": return "UI_TRANSLATIONS";
            default: return null;
        }
    }

    static InputStream script(String binding, InputStream input) throws IOException {
        try (InputStream in = input; ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int n;
            while ((n = in.read(buffer)) != -1) bytes.write(buffer, 0, n);
            JSONArray values = new JSONArray(bytes.toString("UTF-8"));
            StringBuilder script = new StringBuilder();
            int index = 0;
            for (String key : binding.split(" ")) {
                String literal = JSONObject.quote(values.get(index++).toString())
                        .replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
                String expr = "JSON.parse(" + literal + ")";
                if ("UI_TRANSLATIONS".equals(key)) script.append("Object.assign(UI_TRANSLATIONS,").append(expr).append(");");
                else {
                    if (!key.startsWith("window.")) script.append("const ");
                    script.append(key).append('=').append(expr).append(';');
                }
            }
            return new ByteArrayInputStream(script.toString().getBytes(StandardCharsets.UTF_8));
        } catch (org.json.JSONException error) { throw new IOException(error); }
    }
}
