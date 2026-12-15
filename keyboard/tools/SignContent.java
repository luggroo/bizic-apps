import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;

/** Trusted release runner. Use the existing Android release key without exporting it. */
class SignContent {
    static String sign(PrivateKey key, String record) throws Exception {
        var signer = Signature.getInstance(key.getAlgorithm().equals("EC") ? "SHA256withECDSA" : "SHA256withRSA");
        signer.initSign(key);
        signer.update(record.getBytes(StandardCharsets.US_ASCII));
        return Base64.getEncoder().encodeToString(signer.sign());
    }

    // Each fallback segment is raw data followed by a signature bound to its
    // parent digest and position. No index request is needed on the device.
    static void segments(Path file, PrivateKey key, String digest) throws Exception {
        int block = 1024 * 1024;
        if (Files.size(file) <= block) return;
        try (var in = Files.newInputStream(file)) {
            for (int index = 0; ; index++) {
                byte[] data = in.readNBytes(block);
                if (data.length == 0) break;
                var signer = Signature.getInstance(key.getAlgorithm().equals("EC") ? "SHA256withECDSA" : "SHA256withRSA");
                signer.initSign(key);
                signer.update(("segment-v1 " + digest + " " + index + "\n").getBytes(StandardCharsets.US_ASCII));
                signer.update(data);
                try (var out = Files.newOutputStream(file.resolveSibling(file.getFileName() + ".seg" + index))) {
                    out.write(data);
                    out.write(signer.sign());
                }
            }
        }
    }

    static String describe(Path file) throws Exception {
        var digest = MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(file));
        return Files.size(file) + " " + HexFormat.of().formatHex(digest);
    }

    public static void main(String[] args) throws Exception {
        var archive = Path.of(args[1]);
        var channel = archive.getFileName().toString().replaceFirst("\\.zip$", "");
        var store = KeyStore.getInstance(new java.io.File(args[0]), System.getenv("ANDROID_STORE_PASSWORD").toCharArray());
        var alias = System.getenv("ANDROID_KEY_ALIAS");
        if (!MessageDigest.isEqual(store.getCertificate(alias).getEncoded(), Files.readAllBytes(Path.of(args[3]))))
            throw new GeneralSecurityException("Signing identity does not match the Android content publisher");
        var key = (PrivateKey) store.getKey(alias, System.getenv("ANDROID_KEY_PASSWORD").toCharArray());
        var record = String.join(" ", channel, args[2], describe(archive));
        var json = "{\"record\":\"" + record + "\",\"signature\":\"" + sign(key, record) + "\"";
        segments(archive, key, record.split(" ")[3]);
        json += ",\"segments\":\"1\"";
        var patch = archive.resolveSibling(channel + ".delta");
        if (Files.exists(patch)) {
            try (var in = new java.io.DataInputStream(Files.newInputStream(patch))) {
                var delta = in.readInt() + " " + describe(patch);
                segments(patch, key, delta.split(" ")[2]);
                json += ",\"delta\":\"" + delta + "\",\"deltaSignature\":\"" + sign(key, record + " " + delta) + "\"";
            }
        }
        Files.writeString(archive.resolveSibling(channel + ".json"), json + "}\n");
    }
}
