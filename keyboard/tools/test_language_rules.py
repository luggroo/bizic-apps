#!/usr/bin/env python3
"""Run from the repository root with Python 3.10+, Node, JDK and C++17.

python3 keyboard/tools/test_language_rules.py [--baseline /path/to/pr115-worktree]
"""

import argparse
import os
import re
import subprocess
import sys
import unicodedata
from pathlib import Path
from tempfile import TemporaryDirectory

from default_ipa import candidate_ipa
from language_rules import ROOT, SUFFIX, conversions, shortcuts, syllables, trans


# Exercise the actual public and adapter calls. The legacy Java and JS hosts
# hide modals until a prefix is typed, unlike explicit Rime suffix expansion.
CPP = r'''
#include "language_rules.hpp"
#include <cassert>
#include <iostream>
using namespace tujia::rules;
int main() {
    assert(yeToIpa("yix") == "ji⁵⁵");
    assert(yeToIpa("yer gaf") == "jɤ²¹ ka³⁵");
    assert(yeToIpa("bav") == "pa⁵³" && yeToIpa("gaf-liex") == "ka³⁵liɛ⁵⁵");
    assert(yeToMarked("yer gaf") == "yě gá");
    assert(yeToIpa("gaf-?").empty() && splitYe("xx").empty());
    assert((splitYe("niexxix") == std::vector<std::string>{"niex", "xix"}));
    assert(follows("bo", "la") && !follows("mo", "ma") && !follows("bo-ma", "zo"));
    std::string line;
    while (std::getline(std::cin, line)) {
        auto key = line.substr(1);
        if (line[0]=='i') std::cout << yeToIpa(key);
        if (line[0]=='m') std::cout << yeToMarked(key);
        if (line[0]=='d') std::cout << directIpa(key);
        if (line[0]=='c') std::cout << convertedChain(key);
        if (line[0]=='p') {
            auto prefix = normalizedIpa(key.substr(1, key.find('|')-1));
            auto entry = normalizedIpa(key.substr(key.find('|')+1));
            std::cout << ipaMatch(prefix, entry, key[0]-'0');
        }
        if (line[0]=='s') {
            auto chain = key.substr(1, key.find('|')-1);
            auto prefix = key.substr(key.find('|')+1);
            for (const auto& e : endings) {
                auto form = key[0]=='0' ? e.ye : e.marked;
                if (form.empty() || (e.modal && prefix.empty())) continue;
                if (!follows(chain, e.base) || !matchesPrefix(e, prefix)) continue;
                std::cout << e.base << ':' << separator(chain, e.base) << form
                          << ':' << gloss(chain, e) << '|';
            }
        }
        std::cout << '\n';
    }
}
'''

JAVA = r'''
package biz.tujia.ime;
import java.io.*;
import java.util.*;
import static biz.tujia.ime.VerbEndings.*;
class Probe {
    public static void main(String[] args) throws Exception {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, "UTF-8"));
        for (String line; (line=in.readLine())!=null;) {
            if (line.startsWith("p")) {
                String prefix = line.substring(2, line.indexOf('|'));
                String tsv = line.charAt(1)+"\t"+line.substring(line.indexOf('|')+1)+"\ttarget\n";
                IpaKeyboard kb = new IpaKeyboard(new ByteArrayInputStream(tsv.getBytes("UTF-8")));
                System.out.println(IpaKeyboard.withVerbatim(prefix, kb, 3)
                        .stream().anyMatch(e -> "target".equals(e.gloss)) ? 1 : 0);
                continue;
            }
            if (line.startsWith("c")) {
                System.out.println(convertedChain(line.substring(1)));
                continue;
            }
            boolean ye = line.charAt(1)=='0';
            String chain = line.substring(2, line.indexOf('|'));
            String prefix = line.substring(line.indexOf('|')+1);
            String[][] options = following(chain);
            int extra = prefix.isEmpty() || !chain.isEmpty() ? 0 : MODALS.length;
            for (int i=0; i<options.length+extra; i++) {
                boolean modal = i>=options.length;
                String[] row = modal ? MODALS[i-options.length] : options[i];
                String[] forms = modal ? new String[]{row[ye?2:3]} : spellings(row, ye);
                for (String form : forms) {
                    if (matchesPrefix(prefix, row, form, modal))
                        System.out.print(row[0]+":"+separator(chain,row[0])+form+":"+row[1]+"|");
                }
            }
            System.out.println();
        }
    }
}
'''

JS = r'''
const fs = require('node:fs'), vm = require('node:vm');
const context = {};
vm.runInNewContext(fs.readFileSync('site/keyboard/verb-endings.js', 'utf8'), context);
const rules = context.createVerbEndings('');
for (const line of fs.readFileSync(0,'utf8').trimEnd().split('\n')) {
  if (line[0]==='c') { console.log(rules.convertedChain(line.slice(1))); continue; }
  const [chain,prefix] = line.slice(2).split('|');
  const rows = rules.options(chain,+line[1],prefix,{},'',1,false);
  console.log(rows.map(r=>r.base+':'+rules.separator(chain,r.base)+r.form.slice(1)+':'+r.short+'|').join(''));
}
'''


# Test the Web entry point with one isolated dictionary entry per query.
IPA_JS = r'''
const fs = require('node:fs'), vm = require('node:vm');
const script = new vm.Script(fs.readFileSync('site/keyboard/ipa.js','utf8'));
const node = () => ({append(){}, setAttribute(){}, querySelectorAll(){return []},
                     classList:{toggle(){},add(){}}, addEventListener(){}});
(async () => {
  for (const line of fs.readFileSync(0,'utf8').trimEnd().split('\n')) {
    const [prefix,word] = line.slice(2).split('|');
    const data = line[1]+'\t'+word+'\ttarget\n';
    const context = {
      draft:{...node(),value:prefix}, node, $:node, mode:0, window:{},
      fetch:async()=>({ok:true,text:async()=>data}),
      learnedChoices:()=>[], showCandidatePage(){}
    };
    script.runInNewContext(context);
    await new Promise(resolve=>setImmediate(resolve));
    context.window.ipaCandidates();
    console.log(context.candidateItems.some(e=>e.meaning==='target')?1:0);
  }
})();
'''

# Prefix, entry dialect and rank. Android lacks the southern spelling variants
# marked here. Compare against that narrower legacy behavior explicitly.
IPA_CASES = {
    'p1ma|mã²¹': 1, 'p1mã²¹|mã²¹': 0, 'p1ma²|mã²¹': 2,
    'p1mapu|mã²¹pu³⁵li⁵⁵': 2, 'p1ma³|mã²¹': -1,
    'p2ʔa²¹le|ʔa²¹le⁵⁵': 1, 'p2ʔale|ʔa²¹le⁵⁵': 1,
    'p2ʔa¹³le|ʔa²¹le⁵⁵': -1, 'p2ba³³n|ba³³nõ²¹': 1,
    'p2ʕ|ħɨ³³': 1, 'p2ʕ|ħa³³': -1, 'p1ʕ|ħɨ³³': -1, 'p2ħ|ha³³': 1,
}


def query(root, cmd, inputs):
    return subprocess.check_output(cmd, cwd=root, input="\n".join(inputs)+"\n",
                                   encoding="utf-8").splitlines()


def compare(name, inputs, expected, actual):
    for key, a, b in zip(inputs, expected, actual, strict=True):
        if a != b:
            raise AssertionError((name, key, a, b))


def check_adapters(work, root, inputs, expected):
    work.mkdir()
    probe = work / "Probe.java"
    probe.write_text(JAVA, encoding="utf-8")
    src = root/"keyboard/app/src/main/java/biz/tujia/ime"
    classes = ["VerbEndings", "IpaKeyboard", "CandidateEngine", "NativeCore", "ChineseInputOptions"]
    subprocess.run(["javac", "-encoding", "UTF-8", "-d", work, probe,
                    *[src/(name+".java") for name in classes]], check=True)
    java = ["java", "-Dfile.encoding=UTF-8", "-cp", work, "biz.tujia.ime.Probe"]
    compare("Java", inputs, expected, query(root, java, inputs))
    compare("Web", inputs, expected, query(root, ["node", "-e", JS], inputs))
    web = [str(int(rank >= 0)) for rank in IPA_CASES.values()]
    android = ["0" if key in ("p2ʕ|ħɨ³³", "p2ħ|ha³³") else v for key, v in zip(IPA_CASES, web)]
    compare("Java IPA", IPA_CASES, android, query(root, java, IPA_CASES))
    compare("Web IPA", IPA_CASES, web, query(root, ["node", "-e", IPA_JS], IPA_CASES))
    print(f"{root.name}: {len(inputs)} matching suffix queries, {len(IPA_CASES)} IPA checks "
          "(2 expected Android differences)")


def check_ipa_inventory(cmd):
    # Preserve every source glyph and avoid orphaning a combining mark when
    # dropping the tone it modifies (e.g. mĩ²¹tsʰʉ²̄¹).
    inputs = []
    for line in (ROOT/"keyboard/app/src/main/assets/ipa-completions.tsv").read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        mask, word, _ = line.split("\t", 2)
        full = unicodedata.normalize("NFD", word.replace(" ", ""))
        plain = re.sub(r"[¹²³⁴⁵][\u0300-\u036f]*", "", full)
        for prefix in (full, plain, plain.replace("\u0303", "")):
            inputs.append(f"p{mask}{prefix}|{word}")
    for i, (key, rank) in enumerate(zip(inputs, query(ROOT, cmd, inputs), strict=True)):
        if rank == "-1" or (i % 3 == 0 and rank != "0"):
            raise AssertionError((key, rank))
    print(f"{len(inputs)} IPA inventory queries including NFD, omitted tones and nasalization")


def check_rules(work, baseline):
    subprocess.run([sys.executable, ROOT/"keyboard/tools/generate_language_rules.py", "--check"], check=True)
    cmd = [work/"rules"]
    subprocess.run([os.environ.get("CXX", "c++"), "-std=c++17", "-O2", "-I", ROOT/"keyboard/shared/src",
                    "-x", "c++", "-", "-o", *cmd], input=CPP, encoding="utf-8", check=True)
    assets = ROOT/"keyboard/shared/bundle/Assets"
    forms = {row[1] for name in ("words.tsv", "northern-words.tsv")
             for line in (assets/name).read_text(encoding="utf-8").splitlines()
             if (row := line.split("\t"))[8] == "tujia" and row[0] != "stedt-rn-455031"}
    fixtures = {"i"+y: trans(y) for y in sorted(forms | syllables().keys())}
    fixtures.update({"m"+y: marked for y, (_, marked) in syllables().items()})
    fixtures.update({"d"+k: v for k, v in shortcuts().items()})
    fixtures.update({"dtjha55nga24": "tɕʰa⁵⁵ŋa²⁴", "dkha~35": "kʰã³⁵", "dn|g": "nɡ",
                     "dngazzszzf": "ŋa²⁴", "dnga:55": "ŋa⁵⁵"})
    fixtures.update({"cgaf-"+k: v for k, v in conversions()})
    fixtures.update({key: str(rank) for key, rank in IPA_CASES.items()})
    compare("C++", fixtures, fixtures.values(), query(ROOT, cmd, fixtures))
    print(f"{len(syllables())} syllables, {len(shortcuts())} shortcuts, "
          f"{sum(bool(trans(y)) for y in forms)}/{len(forms)} lexical forms with complete IPA mappings")

    check_ipa_inventory(cmd)
    chains = ["", *[r[0] for r in SUFFIX["root"] + SUFFIX["modals"]], *SUFFIX["convertedChains"]]
    cases = [f"s{style}{chain}|{prefix}" for style in (0, 1) for chain in chains
             for prefix in ("", "d", "do", "def", "ti", "x", "n", "hu", "m", "l", "li", "a")]
    cases += [key for key in fixtures if key.startswith("c")]
    expected = query(ROOT, cmd, cases)
    check_adapters(work/"current", ROOT, cases, expected)
    if baseline:
        check_adapters(work/"baseline", baseline, cases, expected)


def check_rime_diff(work, baseline):
    def indexes(root, dest):
        subprocess.run([sys.executable, root/"keyboard/rime/build.py"], check=True,
                       env={**os.environ, "BIZIC_OUT": str(dest), "PYTHONDONTWRITEBYTECODE": "1"})
        return {p.name: p for p in (dest/"lua").glob("bizic_idx_*.lua")}

    # The initial five-column snapshot predates the evidence-based OV
    # projection. Compare all non-OV keys there. The final PR #115 snapshot
    # also checks every OV key, including the ordered source IDs.
    legacy = not (baseline / "keyboard/tools/ov_evidence.py").exists()
    changed_projection = set()
    if legacy:
        from generate_session_index import phrase_rows
        changed_projection = {phrase.code for phrase in phrase_rows()}
    def shard(path):
        return [line for line in path.read_text(encoding="utf-8").splitlines()[2:-1]
                if line.partition("\t")[0] not in changed_projection]

    old = indexes(baseline, work/"old")
    new = indexes(ROOT, work/"new")
    assert old and old.keys() == new.keys()
    keys = rows = changed_keys = changed_rows = 0
    changed_forms = set()
    for name in old:
        a = shard(old[name])
        b = shard(new[name])
        for x, y in zip(a, b, strict=True):
            keys += 1
            before = changed_rows
            ka, xa = x.split("\t", 1)
            kb, xb = y.split("\t", 1)
            assert ka == kb
            for sa, sb in zip(xa.split("#"), xb.split("#"), strict=True):
                if not sa and not sb:
                    continue
                for ra, rb in zip(sa.split("\t"), sb.split("\t"), strict=True):
                    rows += 1
                    if ra == rb:
                        continue
                    u, v = ra.split("|"), rb.split("|")
                    if legacy:
                        u.append("")
                    if u[3].endswith(" · 组合"):
                        u[3] = u[3].removesuffix(" · 组合") + "‹组›"
                    if u == v:
                        continue
                    changed_rows += 1
                    assert u[:2] == v[:2] and u[3:] == v[3:] and v[2] == trans(v[0]), (u, v)
                    assert v[2] == candidate_ipa(u[2]) or v[2].replace("ji", "i") == candidate_ipa(u[2]), (u, v)
                    changed_forms.add(v[0])
            changed_keys += changed_rows > before
    if legacy:
        print(f"OV keys checked separately against the final PR projection: {len(changed_projection)}")
    print(f"Default IPA and yi corrections: {changed_keys}/{keys} keys, {changed_rows}/{rows} records, "
          f"{len(changed_forms)} distinct spellings")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", type=Path, help="final PR #115 checkout (340b0a6)")
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        check_rules(Path(temp), args.baseline)
        if args.baseline:
            check_rime_diff(Path(temp), args.baseline)
