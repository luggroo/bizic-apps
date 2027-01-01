package biz.tujia.ime;

import android.app.Instrumentation;
import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.os.Bundle;
import android.os.SystemClock;
import android.system.Os;
import java.io.*;
import java.util.*;
import java.util.zip.ZipFile;

// Compiled into a disposable debug package only. Inputs are fixed CI fixtures
// copied to its private directory. No test hook in the production downloader.
public class HybridProbe extends Instrumentation {
    private String stage;
    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        stage = args.getString("stage");
        start();
    }
    private static void check(boolean value, String message) {
        if (!value) throw new AssertionError(message);
    }
    private static String sample(Context ctx) throws Exception {
        ContentAssets a = ContentChannel.assets(ctx);
        try (AssetFileDescriptor fd = ContentChannel.lexicon(ctx);
             InputStream ipa = a.open("handwriting-ipa.tsv");
             InputStream tones = a.open("handwriting-tones.tsv");
             CandidateEngine engine = new CandidateEngine(fd.getParcelFileDescriptor().getFd(), fd.getStartOffset(), fd.getLength(), ipa, tones)) {
            StringBuilder result = new StringBuilder();
            for (String q : new String[]{"gaf","ga","ma","ngaf","guo","jiexie","gá","bizika","gaf lie"}) {
                for (CandidateEngine.Mode mode : CandidateEngine.Mode.values()) {
                    for (CandidateEngine.Candidate c : engine.lookup(q, mode))
                        result.append(c.lexemeIds).append('/').append(c.text).append('/').append(c.meaning)
                            .append('/').append(c.consumed).append(';');
                }
            }
            check(result.length()>500, "No lexical results");
            return result.toString();
        }
    }
    @Override public void onStart() {
        Bundle report = new Bundle();
        Context ctx = getTargetContext();
        try {
            File root=ctx.getFilesDir(), active=ContentChannel.active(ctx);
            File sampleFile=new File(root,"reference.txt");
            int base=BuildConfig.CONTENT_REVISION;
            if ("migrate".equals(stage)) {
                check(!IndexInstaller.image(ctx,base+2).exists(),"Expected pre-0.5 layout");
                check(!sample(ctx).contains("QA-CORRECTION"), "Unexpected uncompiled entry");
                long deadline=SystemClock.elapsedRealtime()+100_000;
                while (!IndexInstaller.image(ctx,base+2).isFile() && SystemClock.elapsedRealtime()<deadline) {
                    SystemClock.sleep(300);
                }
                check(IndexInstaller.image(ctx,base+2).length()>0,"Offline migration failed");
                check(!sample(ctx).contains("QA-CORRECTION"), "Mixed versions in same process");
                report.putString("detail","Migrated existing ZIP offline and kept current generation pinned");
            } else if ("commit".equals(stage) || "reopen".equals(stage)) {
                String actual=sample(ctx);
                check(actual.contains("QA-CORRECTION"), "Updated entry not found");
                try(ZipFile z=new ZipFile(active)) {
                    check(ContentChannel.version(z)==base+2,"Wrong active revision");
                }
                check(!IndexInstaller.image(ctx,base+1).exists(), "Orphaned image");
                report.putString("detail","updated candidate visible, prior image pruned");
            } else {
                boolean first="full".equals(stage);
                String before=sample(ctx);
                if (first) {
                    try (DataOutputStream out=new DataOutputStream(new FileOutputStream(sampleFile))) {
                        out.write(before.getBytes("UTF-8"));
                    }
                } else {
                    byte[] data=new byte[(int)sampleFile.length()];
                    try(DataInputStream in=new DataInputStream(new FileInputStream(sampleFile))) { in.readFully(data); }
                    check(before.equals(new String(data,"UTF-8")), "Bundled/local candidates differ");
                }
                File next=new File(root,"full.zip");
                if (!first) {
                    next=new File(root,"rebuilt.zip");
                    try (FileOutputStream stream=new FileOutputStream(next)) {
                        ContentDelta.apply(active,new File(root,"next.delta"),base+1,
                                Integer.parseInt(new BufferedReader(new FileReader(new File(root,"length"))).readLine()),stream);
                        stream.getFD().sync();
                    }
                    try(ZipFile bad=new ZipFile(new File(root,"bad.zip"))) {
                        try {
                            IndexInstaller.prepare(ctx,bad);
                            throw new AssertionError("Accepted missing TSV");
                        } catch(IOException expected) { check(!IndexInstaller.image(ctx,base+3).exists(),"Partial index visible"); }
                    }
                }
                long begin=SystemClock.elapsedRealtimeNanos();
                try (ZipFile zip=new ZipFile(next)) { IndexInstaller.prepare(ctx,zip); }
                long elapsed=SystemClock.elapsedRealtimeNanos()-begin;
                Os.rename(next.getPath(),active.getPath());
                int rev=base+(first?1:2);
                IndexInstaller.prune(ctx,rev);
                check(before.equals(sample(ctx)), "In-flight generation changed");
                String hwm="";
                try(BufferedReader status=new BufferedReader(new FileReader("/proc/self/status"))) {
                    for(String l;(l=status.readLine())!=null;) if(l.startsWith("VmHWM:")) hwm=l;
                }
                report.putString("detail",stage+" compile_ms="+elapsed/1e6+" "+hwm+" bytes="+IndexInstaller.image(ctx,rev).length());
            }
            report.putString("result","PASS");
            finish(-1,report);
        } catch(Throwable t) {
            report.putString("failure",android.util.Log.getStackTraceString(t));
            finish(0,report);
        }
    }
}
