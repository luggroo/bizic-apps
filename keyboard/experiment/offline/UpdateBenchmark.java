package biz.tujia.ime;

import java.io.File;
import java.io.FileOutputStream;
import java.lang.management.ManagementFactory;
import java.lang.management.ThreadMXBean;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.DigestOutputStream;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.zip.ZipFile;

/** Replay ContentUpdateJob's local rebuild, excluding downloads, signature checks and Android APIs. */
public final class UpdateBenchmark {
    public static void main(String[] args) throws Exception {
        ThreadMXBean cpu = ManagementFactory.getThreadMXBean();
        boolean withCPU = cpu.isCurrentThreadCpuTimeSupported() && cpu.isThreadCpuTimeEnabled();
        File previous = new File(args[0]);
        Path target = Path.of(args[1]);
        File patch = new File(args[2]);
        byte[] expected = MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(target));
        Path temp = target.resolveSibling("rebuilt.zip");
        try (ZipFile zip = new ZipFile(previous)) {
            int base = Integer.parseInt(new String(zip.getInputStream(zip.getEntry("version")).readAllBytes()));
            int size = Math.toIntExact(Files.size(target));
            for (boolean first : new boolean[]{true, false}) {
                // Stored APK members support direct seeks. Simulate that stream with a host file.
                File active = first ? temp.resolveSibling("absent.zip").toFile() : previous;
                ContentAssets assets = name -> {
                    if (!first || !name.equals(BundledContent.ZIP)) throw new AssertionError(name);
                    return Files.newInputStream(previous.toPath());
                };
                long[] timings = new long[9], cpuTimings = new long[9];
                for (int i = -1; i < timings.length; ++i) {
                    long cpuStart = withCPU ? cpu.getCurrentThreadCpuTime() : 0;
                    long start = System.nanoTime();
                    MessageDigest hash = MessageDigest.getInstance("SHA-256");
                    try (FileOutputStream out = new FileOutputStream(temp.toFile())) {
                        ContentDelta.Source src = ContentDelta.source(base, first ? base : base - 1, assets, active);
                        ContentDelta.apply(src, patch, base, size, new DigestOutputStream(out, hash));
                        out.getFD().sync();
                    }
                    if (!Arrays.equals(hash.digest(), expected)) throw new AssertionError("Digest mismatch");
                    if (i >= 0) {
                        timings[i] = System.nanoTime() - start;
                        if (withCPU) cpuTimings[i] = cpu.getCurrentThreadCpuTime() - cpuStart;
                    }
                    if (first && active.exists()) throw new AssertionError("Unexpected data copy");
                    if (Files.mismatch(temp, target) != -1) throw new AssertionError("Corrupted output");
                    Files.delete(temp);
                }
                Arrays.sort(timings);
                Arrays.sort(cpuTimings);
                System.out.printf("%s rebuild median %.3f ms", first ? "bundled" : "active",
                        timings[timings.length / 2] / 1e6);
                if (withCPU) System.out.printf(" (thread CPU %.3f ms)", cpuTimings[cpuTimings.length / 2] / 1e6);
                System.out.println();
            }
        }
    }
}
