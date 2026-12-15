package biz.tujia.ime;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** Reads the same pronunciation settings definition loaded by the website. */
final class ChineseInputConfig {
    final String[] labels;
    final int[] masks;
    final ChineseInputOptions defaults;
    private static ChineseInputConfig instance;

    private ChineseInputConfig(JSONObject json) throws JSONException {
        JSONArray pairs = json.getJSONArray("fuzzyPairs");
        labels = new String[pairs.length()];
        masks = new int[pairs.length()];
        int all = 0;
        for (int i = 0; i < pairs.length(); i++) {
            JSONObject pair = pairs.getJSONObject(i);
            labels[i] = pair.getString("label");
            masks[i] = pair.getInt("mask");
            if (labels[i].isEmpty() || masks[i] <= 0 || (masks[i] & ~255) != 0 || (all & masks[i]) != 0)
                throw new JSONException("Invalid Chinese fuzzy pair");
            all |= masks[i];
        }
        if (pairs.length() == 0) throw new JSONException("No Chinese fuzzy pairs");
        defaults = new ChineseInputOptions(json.getBoolean("mandarinByDefault"),
                json.getBoolean("southwesternByDefault"), json.getBoolean("fuzzyByDefault") ? all : 0, masks);
    }

    static synchronized ChineseInputConfig get(Context context) {
        if (instance != null) return instance;
        try (InputStream in = context.getAssets().open("chinese-input-settings.js");
             ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[1024];
            int count;
            while ((count = in.read(buffer)) != -1) bytes.write(buffer, 0, count);
            String source = new String(bytes.toByteArray(), StandardCharsets.UTF_8);
            int start = source.indexOf('{'), end = source.lastIndexOf('}');
            if (start < 0 || end < start) throw new JSONException("Missing settings object");
            instance = new ChineseInputConfig(new JSONObject(source.substring(start, end + 1)));
            return instance;
        } catch (IOException | JSONException failure) {
            throw new IllegalStateException("Chinese input settings unavailable", failure);
        }
    }
}
