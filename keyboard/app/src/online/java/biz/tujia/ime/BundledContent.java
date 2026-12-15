package biz.tujia.ime;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/** The APK stores the ZIP uncompressed, so AssetInputStream.skip seeks directly.
 * Each open gets a separate cursor. The small index contains only names and offsets. */
final class BundledContent implements ContentAssets {
    static final String ZIP = "content-v1.zip";
    private final ContentAssets assets;
    private final Map<String, Integer> offsets = new HashMap<>();

    BundledContent(ContentAssets assets) throws IOException {
        this.assets = assets;
        try (BufferedReader index = new BufferedReader(new InputStreamReader(
                assets.open("content-v1.idx"), StandardCharsets.US_ASCII))) {
            String line;
            while ((line = index.readLine()) != null) {
                int tab = line.indexOf('\t');
                if (tab <= 0) throw new IOException("Malformed content index");
                offsets.put(line.substring(tab + 1), Integer.parseInt(line.substring(0, tab)));
            }
        } catch (NumberFormatException invalid) { throw new IOException(invalid); }
    }

    @Override public InputStream open(String name) throws IOException {
        Integer offset = offsets.get(name);
        if (offset == null) throw new FileNotFoundException(name);
        DataInputStream raw = new DataInputStream(assets.open(ZIP));
        ZipInputStream zip = new ZipInputStream(new BufferedInputStream(raw, 32768));
        try {
            if (raw.skipBytes(offset) != offset) throw new EOFException(name);
            ZipEntry entry = zip.getNextEntry();
            if (entry == null || !entry.getName().equals(name)) throw new IOException("Invalid ZIP offset: " + name);
            return zip;
        } catch (IOException | RuntimeException error) {
            zip.close();
            throw error;
        }
    }
}
