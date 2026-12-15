"""Run the Android patcher and HTTP transport on a stock JDK, without an SDK or network."""
from pathlib import Path
import os
from random import Random
import subprocess
import sys
import tempfile
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from content_delta import build
from content_archive import ARCHIVE, INDEX, offsets


def archive(path, version, files):
    with ZipFile(path, 'w', ZIP_DEFLATED) as z:
        z.writestr('version', str(version))
        for name, data in files.items():
            z.writestr(name, data)


def run_checks(work, releases):
    src = ROOT / 'app/src/online/java/biz/tujia/ime'
    subprocess.run(['java', '-m', 'jdk.compiler/com.sun.tools.javac.Main',
                    '-d', work, ROOT / 'tools/SignContent.java', src / 'ContentDelta.java', src / 'ContentDownload.java', src / 'ContentProgress.java',
                    ROOT / 'app/src/main/java/biz/tujia/ime/ContentAssets.java', src / 'BundledContent.java',
                    ROOT / 'qa/ContentDeltaTest.java'], check=True)

    def verify(old, new):
        # STORED member at a nonzero offset, like the APK produced by AGP.
        apk = work / 'app.apk'
        with ZipFile(apk, 'w') as outer, ZipFile(old) as inner:
            outer.writestr('classes.dex', b'prefix' * 137)
            outer.write(old, 'assets/' + ARCHIVE)
            outer.writestr('assets/' + INDEX, offsets(inner))
        subprocess.run(['java', '-cp', work, 'biz.tujia.ime.ContentDeltaTest', old, new,
                        new.with_suffix('.delta'), apk], check=True)

    old, new = work / 'old.zip', work / 'new.zip'
    random = Random(42)
    same = random.randbytes(256_000)
    archive(old, 100, {'removed.tsv': b'gone', 'same.tsv': same, 'changed.tsv': b'old'})
    archive(new, 104, {'changed.tsv': b'new', 'renamed.tsv': same, 'added.tsv': random.randbytes(45000)})
    build(old, new)
    patch = new.with_suffix('.delta')
    assert patch.stat().st_size < new.stat().st_size // 4
    first = patch.read_bytes()
    build(old, new)
    assert first == patch.read_bytes()
    verify(old, new)
    broken = work / 'broken.zip'
    broken.write_bytes(b'not a zip')
    for base in [new, work / 'missing.zip', broken]:
        patch.write_bytes(b'stale')
        build(base, new)
        assert not patch.exists(), 'Ineligible patch must not be advertised'
    archive(new, 105, {'all-new.tsv': random.randbytes(200000)})
    build(old, new)
    assert patch.stat().st_size > new.stat().st_size, 'A larger patch must still be available'
    verify(old, new)
    # Keep a patch saving less than 25%. Exercise the real release signer
    # with a throwaway identity, never with CI signing credentials.
    archive(new, 106, {'same.tsv': same, 'new.tsv': random.randbytes(3_200_000)})
    build(old, new)
    assert new.stat().st_size * 0.75 < patch.stat().st_size < new.stat().st_size
    store, cert = work / 'test.p12', work / 'test.der'
    key_args = ['-keystore', store, '-alias', 'test', '-storepass', 'ephemeral']
    subprocess.run(['keytool', '-genkeypair', '-keyalg', 'RSA', '-dname', 'CN=Test', *key_args], check=True)
    subprocess.run(['keytool', '-exportcert', '-file', cert, *key_args], check=True)
    subprocess.run(['java', '-cp', work, 'SignContent', store, new, '106', cert], check=True,
                   env={**os.environ, 'ANDROID_KEY_ALIAS': 'test', 'ANDROID_STORE_PASSWORD': 'ephemeral',
                        'ANDROID_KEY_PASSWORD': 'ephemeral'})
    subprocess.run(['java', '-cp', work, 'biz.tujia.ime.ContentDeltaTest', cert, new, patch, 'segments'],
                   check=True)
    if releases:
        previous, dist = map(Path, releases)
        for patch in sorted(dist.glob('*.delta')):
            target = patch.with_suffix('.zip')
            verify(previous / target.name, target)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as folder:
        run_checks(Path(folder), sys.argv[1:])
