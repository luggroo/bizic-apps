package biz.tujia.ime;

import ai.onnxruntime.OrtEnvironment;
import java.io.*;
import java.lang.ref.Reference;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.file.*;
import java.util.List;

/** Linux/JVM probe. Loaded only by the local benchmark, never packaged in Android. */
public final class Extras {
    private static final String mode = System.getProperty("probe.mode", "current");
    private static final String medians = "shared/bundle/Assets/handwriting/medians.tsv";
    private static final String modelDir = "app/src/main/assets/ismantic/";
    private static final List<float[]> ten = List.of(new float[]{15,40,45,39,85,39}, new float[]{48,8,46,90});

    // Alternative input for the benchmark-only, file-backed comparison.
    static ByteBuffer mapped() throws IOException {
        try (FileChannel file = FileChannel.open(Path.of(System.getProperty("probe.file")))) {
            return file.map(FileChannel.MapMode.READ_ONLY, 0, file.size());
        }
    }

    private static long kib(String path, String key) throws IOException {
        try (BufferedReader reader = Files.newBufferedReader(Path.of("/proc/self/" + path))) {
            for (String line; (line = reader.readLine()) != null;)
                if (line.startsWith(key)) return Long.parseLong(line.substring(key.length()).trim().split(" +")[0]);
        }
        throw new IOException(key);
    }

    private static void mark(String phase, long us, int choices) throws IOException {
        Runtime runtime = Runtime.getRuntime();
        long heap = (runtime.totalMemory() - runtime.freeMemory()) / 1024;
        long rss = kib("smaps_rollup", "Rss:");
        long peak = kib("status", "VmHWM:");
        System.out.println(phase + "\t" + rss + "\t" + peak + "\t" + heap + "\t" + us + "\t" + choices);
    }

    private static Object open() throws Exception {
        if (mode.equals("runtime")) return OrtEnvironment.getEnvironment();
        if (mode.equals("strokes")) return new StrokeRecognizer(new FileInputStream(medians));
        if (mode.startsWith("ipa-")) return new IpaKeyboard(new FileInputStream(System.getProperty("probe.ipa")));
        try (InputStream data = new SequenceInputStream(new FileInputStream(modelDir + "mobilenet-v2.onnx.0"),
                new FileInputStream(modelDir + "mobilenet-v2.onnx.1"));
             InputStream labels = new FileInputStream(modelDir + "characters.txt");
             InputStream templates = new FileInputStream(medians)) {
            return new IsmanticRecognizer(data, labels, templates);
        }
    }

    private static int query(Object feature) {
        if (mode.equals("runtime")) return 0;
        if (feature instanceof IpaKeyboard ipa) {
            int size = ipa.complete("a", IpaKeyboard.ALL_DIALECTS).size();
            if (size == 0) throw new AssertionError("no IPA completions");
            return size;
        }
        List<String> candidates = feature instanceof StrokeRecognizer strokes
            ? strokes.recognize(ten, 12) : ((IsmanticRecognizer) feature).recognize(ten, 12, 100, 100);
        if (candidates.size() != 12 || !"十".equals(candidates.get(0))) throw new AssertionError(candidates);
        return candidates.size();
    }

    private static void settle() throws Exception {
        System.gc();
        Thread.sleep(75);
    }

    private static void measure() throws Exception {
        long start = System.nanoTime();
        Object feature = open();
        mark("loaded", (System.nanoTime()-start)/1000, 0);
        start = System.nanoTime();
        int first = query(feature);
        mark("first", (System.nanoTime()-start)/1000, first);
        start = System.nanoTime();
        for (int i=0; i<9; i++) if (query(feature) != first) throw new AssertionError("unstable result");
        mark("ten", (System.nanoTime()-start)/9000, first);
        settle();
        mark("live-gc", 0, first);
        Reference.reachabilityFence(feature);
        if (feature instanceof AutoCloseable closeable) closeable.close();
    }

    public static void main(String[] args) throws Exception {
        Class.forName(NativeCore.class.getName());
        if (Boolean.getBoolean("probe.expected") != NativeCore.SESSION)
            throw new AssertionError("incorrect native build switch");
        mark("startup", 0, 0);
        settle();
        mark("baseline", 0, 0);
        measure();
        settle();
        mark("released-gc", 0, 0);
    }
}
