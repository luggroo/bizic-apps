"""Small counterexamples independent of the full generated OV coverage set."""

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from ov_evidence import corpus_pairs, grammar_pairs, northern_senses, senses
from ov_phrases import compile_phrases


class OVTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.frames = Path(directory.name) / "frames.tsv"
        self.frames.write_text("""noun fish 鱼 fish
noun item 书
verb buy 买 fish
verb sell 卖 fish
attested 看 item
""", encoding="utf8")
        self.records = {}
        self.words = []
        self.hosts = {"buy", "sell", "see"}
        self.readings = {g: {p: 1} for g, p in zip("买卖鱼看书", ["mai", "mai", "yu", "kan", "shu"])}
        self.add("fish", "鱼", "n.", "songf", "fish")
        self.add("book", "书", "n.", "cixpux", "book")
        self.add("buy", "买", "vt.", "pux")
        self.add("sell", "卖", "vt.", "lur")
        self.add("see", "看", "vt.", "bav")

    def add(self, rid, gloss, pos, ye, en="", dialect="北部", freq=1):
        self.records[rid] = [rid, ye, "", gloss, "", "", "", str(freq), "tujia", gloss, ye, ye]
        self.words.append(dict(id=rid, zh=gloss, en=en, pos=pos, dialect=dialect, source="brassett-2004"))

    def project(self, evidence=None):
        lexicon = northern_senses(self.records, self.words)
        with patch("ov_phrases.lexical_sources", return_value=lexicon), \
             patch("ov_phrases.witnesses", return_value=evidence or {}):
            return list(compile_phrases(self.records, self.hosts, self.frames, readings=self.readings))

    def test_whole_sense_wins_without_blocking_homophone(self):
        self.add("whole", "卖鱼", "n+vt.", "songflur")
        self.add("other", "鱼", "n.", "other", "fish")
        hits = self.project()
        self.assertEqual([(p.code, p.label, p.ids, p.source) for p in hits], [
            ("maiyu", "卖鱼", ("whole",), "dictionary"),
            ("maiyu", "买鱼", ("fish", "buy"), "composed"),
        ])
        self.assertEqual(hits[0].components, ("fish", "sell"))

    def test_whole_beats_input_alias(self):
        self.frames.write_text("noun thing 东西\nverb eat 吃 thing\n", encoding="utf8")
        self.readings = {"吃": {"chi": 1}, "东西": {"dongxi": 1}}
        self.hosts.add("eat")
        self.add("thing", "东西", "n.", "yer")
        self.add("eat", "吃", "vt.", "gaf")
        alias = "han-tujia-85-f8914bb80cee28"
        self.add(alias, "吃食", "", "yer gaf")
        self.assertEqual([(p.source, p.ids) for p in self.project()], [("alias", (alias,))])
        self.add("whole", "吃东西", "", "yer gaf")
        self.assertEqual([(p.source, p.ids) for p in self.project()], [("dictionary", ("whole",))])

    def test_no_unlicensed_pairs_or_wrong_noun_senses(self):
        self.add("south", "鱼", "n.", "other", "fish", "南部", freq=100)
        self.add("classifier", "鱼", "cl.", "other", "fish", freq=100)
        self.add("wrong", "鱼", "n.", "other", "surname", freq=100)
        self.add("compound", "鱼塘", "n.", "other", "fish", freq=100)
        self.add("suffix", "鱼", "n.", "-other", "fish", freq=100)
        hits = self.project({("book", "buy", "书", "买"): {"corpus:x"}})
        self.assertEqual([p.ids for p in hits], [("fish", "buy"), ("fish", "sell")])

    def test_direct_pair_beats_frequency_without_productive_extension(self):
        self.add("alt", "鱼", "n.", "other", "fish", freq=100)
        hits = self.project({("fish", "sell", "鱼", "卖"): {"grammar:1"},
                             ("book", "see", "书", "看"): {"corpus:x"}})
        self.assertEqual([p.ids for p in hits], [("alt", "buy"), ("fish", "sell"), ("book", "see")])
        self.assertEqual(hits[-1].evidence, ("corpus:x",))

    def test_host_is_necessary_but_not_sufficient(self):
        self.hosts.remove("buy")
        with self.assertRaisesRegex(ValueError, "buy"):
            self.project()
        self.hosts.add("buy")
        for field, value in [("pos", "vi."), ("dialect", "南部"), ("zh", "另义")]:
            with self.subTest(field=field), patch.dict(self.words[2], {field: value}):
                with self.assertRaisesRegex(ValueError, "buy"):
                    self.project()

    def test_evidence_boundaries(self):
        self.assertEqual(senses("鱼（举例、卖鱼）；鱼塘"), {"鱼", "鱼塘"})
        sentence = dict(id="c", dialect="北部", locations=["龙山"], title="买鱼",
                        spellings=[{"ye": "songf pux."}])
        self.assertEqual(list(corpus_pairs([sentence])), [("songf", "pux", "买鱼", "c")])
        self.assertFalse(list(corpus_pairs([dict(sentence, dialect="南部"),
                                            dict(sentence, locations=["保靖"])])))
        table = "| 拼音 | songf | pux |\n---\nIPA\n| 逐词 | 鱼 | 买 |\n"
        self.assertEqual(len(list(grammar_pairs(table + "# 南部土家语\n" + table))), 1)


if __name__ == "__main__":
    unittest.main()
