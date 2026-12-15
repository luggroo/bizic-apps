"""Change only the shared profile in a temporary tree, then test all its consumers."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILES = (
    "LICENSE", "docs/reference-grammar.md", "tts/kokoro/frontend.cjs",
    "site/ipa-normalize.js", "site/notation-*.js", "site/southern-notation.js", "site/word-entry.js",
    "site/yubao.js", "site/yubao-60*.json", "site/spelling-converter/*.js",
    "site/data.json.gz", "site/dictionary.json.gz", "site/keyboard/ipa.js",
    "site/keyboard/verb-endings.js", "site/keyboard/ipa-completions.tsv", "site/keyboard/index.html",
    "keyboard/rime/macos/resources/conclusion.html",
    "scripts/build-entry-pronunciations.cjs", "scripts/build-spelling-converter.cjs",
    "scripts/build-default-ipa.py", "keyboard/tools/*.py",
    "keyboard/tools/data/language-rules.json", "keyboard/shared/src/language_rules_data.hpp",
    "keyboard/app/src/main/java/biz/tujia/ime/VerbEndings.java",
    "keyboard/app/src/main/java/biz/tujia/ime/IpaKeyboard.java",
    "keyboard/tools/data/ipa/*.tsv", "keyboard/tools/data/ov-frames.tsv",
    "keyboard/tools/data/mandarin.tsv", "keyboard/rime/*.*",
    "keyboard/shared/bundle/Assets/*.tsv", "keyboard/shared/bundle/Assets/licenses/*.txt",
    "keyboard/app/src/main/assets/*.tsv", "keyboard/app/src/main/res/values*/keyboard_setup.xml",
    "keyboard/app/src/main/java/biz/tujia/ime/OutputForm.java",
    "keyboard/app/src/main/java/biz/tujia/ime/ToolbarIcon.java",
)


def check(sandbox):
    for pattern in FILES:
        for original in ROOT.glob(pattern):
            if original.is_file():
                dest = sandbox / original.relative_to(ROOT)
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(original, dest)
    profile = sandbox / "site/ipa-normalize.js"
    source = profile.read_text(encoding="utf8")
    prefix, suffix = source.split("const LONGSHAN_IPA =", 1)
    rules, n = json.JSONDecoder().raw_decode(suffix.lstrip())
    # Artificial values used only in the private fixture, never in the checkout.
    rules["tones"]["f"].insert(0, "45")
    rules["tones"]["v"].insert(0, "54")
    rules["symbols"]["ŋ"] = "ɴ"
    profile.write_text(prefix + "const LONGSHAN_IPA = " + json.dumps(rules, ensure_ascii=False)
                       + suffix.lstrip()[n:], encoding="utf8")

    def run(*cmd):
        subprocess.run(cmd, cwd=sandbox, check=True, env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"})

    run(sys.executable, "scripts/build-default-ipa.py", "--write")
    run(sys.executable, "scripts/build-default-ipa.py")
    run("node", "-e", """
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs');
const {longshanDisplayIPA, normalizeIPA} = require('./site/ipa-normalize.js');
require('./site/spelling-converter/rules.js');
require('./site/spelling-converter/engine.js');
const ipa = s => BizicSpelling.convert(s, 'ye', 'ipa').map(p => p.value ?? p.literal).join('');
assert.equal(ipa('ngaf'), 'ɴa⁴⁵');
const {readWords} = require('./tts/kokoro/frontend.cjs');
assert.equal(readWords('ngaf')[0].ipa, 'ɴa⁴⁵');
assert.equal(readWords('bav')[0].ipa, 'pa⁵⁴');
assert.equal(readWords('pa51', 'ipa')[0].ipa, 'pa⁵⁴');
assert.equal(readWords('gaf-lie')[0].ipa, 'ka⁴⁵liɛ⁵⁵');
assert.equal(readWords('hanf')[0].ipa, 'xɛn⁴⁵');
assert.equal(ipa('bav'), 'pa⁵⁴');
assert.equal(longshanDisplayIPA('pa⁵¹ pa⁵³'), 'pa⁵⁴ pa⁵⁴');
assert.equal(normalizeIPA('pa⁵¹'), 'pa⁵¹');
for(const pitch of ['51','53','54']){
 assert.equal(BizicSpelling.convert('pa'+pitch,'ipa','ye')[0].value,'bav');
}
assert.equal(ipa('gaf-liex'), 'ka⁴⁵liɛ⁵⁵');
assert.equal(ipa('gaf-lie'), 'ka⁴⁵liɛ⁵⁵');
for(const [input,from] of [['gá-lie','accent'],['gá-liē','accent'],['ga2-lie1','brassett']]){
 assert.equal(BizicSpelling.convert(input,from,'ipa').map(p=>p.value??p.literal).join(''),'ka⁴⁵liɛ⁵⁵');
}
for(const pitch of ['45','35','24']){
 assert.equal(BizicSpelling.convert('ka'+pitch+'liɛ⁵⁵','ipa','ye').map(p=>p.value).join(''),'gafliex');
}
assert.equal(longshanDisplayIPA('ŋa²⁴'), 'ɴa⁴⁵');
assert.equal(longshanDisplayIPA('ŋa³⁵'), 'ɴa⁴⁵');
assert.equal(normalizeIPA('ŋa²⁴'), 'ŋa²⁴');
assert.equal(longshanDisplayIPA('a²⁴³'), 'a²⁴³');
const table = vm.runInNewContext(fs.readFileSync('site/entry-pronunciations.js','utf8')+';ENTRY_PHONES');
assert.equal(table.longshan['ngá'], 'ɴa⁴⁵');
assert.equal(table.longshan['bà'], 'pa⁵⁴');
""")
    app = sandbox / "keyboard/app/src/main"
    web = (sandbox / "site/keyboard/ipa-completions.tsv").read_bytes()
    assert web == (app / "assets/ipa-completions.tsv").read_bytes()
    assert "1\tɴa⁴⁵\t我\n".encode() in web
    assert "1\tpa⁵⁴\t看\n".encode() in web
    assert "bav\tpa⁵⁴\n" in (app / "assets/handwriting-ipa.tsv").read_text()
    assert "ai⁵⁴" in (app / "assets/handwriting-tones.tsv").read_text()
    assert "2\tŋo³³\t我\n".encode() in web
    assert "ngaf\tɴa⁴⁵\n" in (app / "assets/handwriting-ipa.tsv").read_text()
    assert "ai⁴⁵" in (app / "assets/handwriting-tones.tsv").read_text()
    assert "pi⁴⁵" in (app / "java/biz/tujia/ime/OutputForm.java").read_text()
    assert "ɤ⁴⁵" in (app / "java/biz/tujia/ime/ToolbarIcon.java").read_text()
    assert "ɤ⁴⁵" in (sandbox / "site/keyboard/index.html").read_text()
    assert "ɴa⁴⁵" in (sandbox / "keyboard/rime/macos/resources/conclusion.html").read_text()
    for example in (app / "res").glob("values*/keyboard_setup.xml"):
        assert "pi⁴⁵" in example.read_text()
    native = (sandbox / "keyboard/shared/src/language_rules_data.hpp").read_text()
    for syllable, ipa in (("bav", "pa⁵⁴"), ("ngaf", "ɴa⁴⁵")):
        assert f'"{syllable}", "{ipa}"' in native
    run(sys.executable, "keyboard/rime/package.py", "packages")
    for platform in ("iOS", "Desktop"):
        with zipfile.ZipFile(next((sandbox / "packages").glob(f"Bizic-{platform}-*.zip"))) as z:
            assert "ngaf|ngá|ɴa⁴⁵|我|".encode() in z.read("lua/bizic_idx_n.lua")
            assert '["ng"]="ŋ"'.encode() in z.read("lua/bizic_codes.lua")
            guide = z.read("Bizic-README.md").decode()
            assert "|音标词典|ngaf|ɴa⁴⁵|我|" in guide
            assert "|音标词典|bav|pa⁵⁴|看|" in guide
            assert "bav|bà|pa⁵⁴|看|".encode() in z.read("lua/bizic_idx_b.lua")
            assert "chirou-lie 得 sɿ²¹ ka⁴⁵liɛ⁵⁵" in guide
            assert "|IPA 直打|nga35|ŋa³⁵|" in guide
    print("PASS: changing one Longshan profile updates all default outputs, preserving direct and source IPA")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        check(Path(folder))
