#!/usr/bin/env python3
import functools
import gzip
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from candidate_previews import preview_assets
from prepare_keyboard_assets import CHINESE_INPUT_SETTINGS, CONVERTER, CONVERTER_FILES, asset_files


class KeyboardAssetsTest(unittest.TestCase):
    def test_release_variants_filter_candidates_and_retain_tima(self):
        typing, audit = asset_files(True)
        handwriting, _ = asset_files(False)
        for variant in (typing, handwriting):
            self.assertEqual(variant["chinese-input-settings.js"], CHINESE_INPUT_SETTINGS.read_bytes())
        source = CHINESE_INPUT_SETTINGS.read_text(encoding="utf-8")
        config = json.loads(source[source.index("{"):source.rindex("}") + 1])
        self.assertTrue(config["mandarinByDefault"] and config["southwesternByDefault"] and config["fuzzyByDefault"])
        masks = [item["mask"] for item in config["fuzzyPairs"]]
        self.assertTrue(all(item["label"] for item in config["fuzzyPairs"]))
        self.assertEqual(sum(masks), 255)
        self.assertEqual(sum(masks), functools.reduce(int.__or__, masks, 0), "fuzzy groups must not overlap")
        for name in CONVERTER_FILES:
            expected = (CONVERTER / name).read_bytes()
            self.assertEqual(typing[f"spelling-converter/{name}"], expected)
            self.assertEqual(handwriting[f"spelling-converter/{name}"], expected)
        for name in ("words.tsv", "northern-words.tsv", "ipa-completions.tsv", "ngrams.tsv", "syllable_senses.tsv", "gloss-pinyin.tsv"):
            self.assertEqual(typing[name], handwriting[name])
        self.assertNotIn("zh-中国共产党".encode(), typing["words.tsv"])
        self.assertNotIn("男生殖器".encode(), typing["northern-words.tsv"])
        self.assertNotIn("男生殖器".encode(), typing["gloss-pinyin.tsv"])
        self.assertIn("簸箕\tbo'ji".encode(), typing["gloss-pinyin.tsv"])
        self.assertIn("吃饭\tchi'fan".encode(), typing["gloss-pinyin.tsv"])
        self.assertNotIn("阴茎".encode(), typing["ipa-completions.tsv"])
        self.assertIn("stedt-rn-354871".encode(), typing["northern-words.tsv"])
        self.assertIn("w684\tgaf".encode(), typing["words.tsv"])
        self.assertIn("土家族".encode(), typing["northern-words.tsv"])
        self.assertIn("苗族".encode(), typing["northern-words.tsv"])
        for word in ("杀", "神", "土司", "打死", "枪", "祭祖", "鬼"):
            self.assertIn(f"zh-{word}\t".encode(), typing["words.tsv"])
        for word in ("杀人", "拜神", "手枪"):
            self.assertNotIn(f"zh-{word}\t".encode(), typing["words.tsv"])
        self.assertIn("w2039\tsenr\t\t挨\t神".encode(), typing["northern-words.tsv"])
        self.assertIn("pʰu²¹sa²¹\t神".encode(), typing["ipa-completions.tsv"])
        previews = {key: row for name, data in typing.items() if name.startswith("candidate-previews/")
                    for key, row in json.loads(data).items()}
        self.assertEqual(previews["w684"][3], "ka³⁵")
        preview = previews["ipa:ŋa³⁵:我"]
        self.assertEqual(preview[:4], ["w1585", "ngá", "ngaf", "ŋa³⁵"])
        self.assertGreater(len(preview), 6, "multiple documented articles must not hide the preview")
        self.assertIn("han-tujia-566-0affea006692fc", {option[0] for option in preview[6:]})
        self.assertEqual(len({preview[0], *(option[0] for option in preview[6:])}), len(preview) - 5)
        self.assertEqual({name: data for name, data in typing.items() if name.startswith("candidate-previews/")},
                         {name: data for name, data in handwriting.items() if name.startswith("candidate-previews/")})
        self.assertEqual(typing["ipa-completions.tsv"].count("1\tŋa³⁵\t我\n".encode()), 1)
        for name in ("ipa-completions.tsv", "handwriting-ipa.tsv", "handwriting-tones.tsv"):
            self.assertNotIn("²⁴".encode(), handwriting[name])
        self.assertIn("w158\taxyer".encode(), typing["northern-words.tsv"])
        self.assertIn("biif\t杀".encode(), typing["syllable_senses.tsv"])
        self.assertTrue(any(row[2] == "保留梯玛" for row in audit))
        for name in ("onnxruntime-LICENSE.txt", "onnxruntime-ThirdPartyNotices.txt"):
            path = f"licenses/{name}"
            self.assertIn(path, handwriting)
            self.assertNotIn(path, typing)


    def test_ipa_preview_uses_all_matching_articles_and_dialect_evidence(self):
        def entry(key, dialect, reading, gloss="我"):
            return {"id": key, "zh": gloss, "dialects": [dialect],
                    "attestations": [{"id": key + "-witness", "dialect": dialect, "zh": gloss}],
                    "notations": {"ipa": [{"text": reading, "attestationIds": [key + "-witness"]}]}}

        # A native spelling for a different reading must not be displayed as
        # if it were attested for the IPA completion.
        core = entry("z-core", "北部", "ŋa²⁴")
        core["notations"]["ipa"].append({"text": "ŋa³⁵", "attestationIds": ["z-core-witness"]})
        entries = [entry("a-northern", "北部", "ŋa²⁴"), core,
                   entry("b-northern", "北部", "ŋa³⁵"),
                   entry("c-other-gloss", "北部", "ŋa²⁴", "你"),
                   entry("s-literal", "南部", "ŋa²⁴"),
                   entry("s-other-pitch", "南部", "ŋa³⁵")]
        files = {"words.tsv": ("id\tword\tkind\tdiacritic\trecommended\tmeaning\n"
                               "z-core\tngaf\ttujia\tngá\t牙\t我\n").encode(),
                 "northern-words.tsv": "a-northern\tngar\ttujia\tngǎ\t牙\t我\n".encode(),
                 "handwriting-ipa.tsv": "ngaf\tŋa³⁵\nngar\tŋa²¹\n".encode(),
                 "ipa-completions.tsv": "1\tŋa³⁵\t我\n2\tŋa²⁴\t我\n1\tŋa³⁵\t未见\n".encode()}
        with tempfile.TemporaryDirectory() as tmp:
            dictionary = Path(tmp) / "dictionary.json.gz"
            with gzip.open(dictionary, "wt", encoding="utf-8") as stream:
                json.dump({"words": entries, "wordAliases": {}}, stream)
            previews = {key: row for data in preview_assets(files, dictionary).values()
                        for key, row in json.loads(data).items()}
        north = previews["ipa:ŋa³⁵:我"]
        self.assertEqual(north[:4], ["z-core", "ngá", "ngaf", "ŋa³⁵"])
        self.assertEqual([option[0] for option in north[6:]], ["a-northern", "b-northern"])
        self.assertEqual(north[6][1:4], ["", "", "ŋa³⁵"])
        self.assertEqual(previews["ipa:ŋa²⁴:我"][:4], ["s-literal", "", "", "ŋa²⁴"])
        self.assertNotIn("ipa:ŋa³⁵:未见", previews)


if __name__ == "__main__":
    unittest.main()
