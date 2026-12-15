#!/usr/bin/env python3
import functools
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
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
        self.assertEqual(previews["ipa:ŋa³⁵:我"][:4], ["w1585", "ngá", "ngaf", "ŋa³⁵"])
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


if __name__ == "__main__":
    unittest.main()
