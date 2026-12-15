"""Check shared comparison rules and the reconciliation candidate pipeline."""
import copy
import importlib.util
import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('reconcile', SCRIPT/'reconcile-lexical-variants.py')
reconcile = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reconcile)


class LexicalComparisonTests(unittest.TestCase):
    def test_variant_relations(self):
        cases = [
            ('xiex', 'xiev', 'x/v'), ('hxiex', 'hxiev', 'x/v'),
            ('niexxix', 'nievxiv', 'x/v'), ('erx', 'erv', 'x/v'),
            ('bixtiex', 'bivtev', 'x/v'),
            ('tief', 'tef', 'spelling'), ('diex', 'dex', 'spelling'),
            ('nier', 'ner', 'spelling'), ('lier', 'ler', 'spelling'),
            ('biex', 'bev', ''), ('piex', 'pev', ''), ('miex', 'mev', ''),
            ('fiex', 'fev', ''), ('wiex', 'wev', ''), ('iex', 'ex', ''),
            ('sir', 'sirkarcar', ''), ('diefkaxlax', 'caxhox', ''),
            ('-axief', '-avief', ''), ('naffaf', 'naffav', 'surface'),
            ('naffaf', 'naf fav', ''),
        ]
        reconcile.prepare_forms((text, ()) for a, b, _ in cases for text in (a, b))
        for first, second, expected in cases:
            with self.subTest(first=first, second=second):
                self.assertEqual(reconcile.tone_relation(reconcile.parse(first), reconcile.parse(second)), expected)
        self.assertEqual(reconcile.parse('-axief', ['-aɕiɛ²⁴']), ())
        self.assertEqual(reconcile.parse('niexi'), ())
        self.assertEqual(reconcile.parse('arxief'), ())

    def test_pure_spelling_candidates_do_not_become_tone_notes(self):
        def word(ident, text, gloss):
            return {'id': ident, 'dialect': '北部', 'zh': gloss, 'pos': 'v',
                    'sourceIds': ['source-test'], '_display': {'ye': [{'text': text}]}}
        core = {'wordAliases': {}, 'words': [
            word('d1', 'diex', '能'), word('d2', 'dex', '能'),
            word('t1', 'tiex', '摘'), word('t2', 'tev', '摘'),
            word('b1', 'biex', '空'), word('b2', 'bev', '空'),
            word('s1', 'sir', '草'), word('s2', 'sirkarcar', '草'),
            word('c1', '-axief', '来'), word('c2', '-avief', '来'),
            word('h1', 'xiex', '红'), word('h2', 'xiev', '黑'),
        ]}
        underlying = word('zunder', 'naffaf', '系')
        underlying['_display']['ye'].append({'text': 'neffav'})
        surface = word('asurface', 'naffav', '系')
        surface['_display']['ye'].append({'text': 'nieffav'})
        core['words'].extend([underlying, surface])
        before = copy.deepcopy(core)
        original_read = Path.read_text

        def read_text(path, *args, **kwargs):
            if path == SCRIPT/'lexical-variant-decisions.json':
                return '{"merge": {}, "separate": {}}'
            if path == SCRIPT/'han-tujia-chinese-senses.tsv':
                return '能\t能\n摘\t摘\n空\t空\n草\t草\n来\t来\n红\t红\n黑\t黑\n系\t系\n'
            return original_read(path, *args, **kwargs)

        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary)
            args = SimpleNamespace(details=output/'details.json', site=output/'groups.js', audit=output/'audit.tsv')
            with patch.object(Path, 'read_text', read_text), redirect_stdout(io.StringIO()):
                reconcile.reconcile(core, args)
            report = json.loads(args.details.read_text())
        self.assertEqual({tuple(group) for group in report['groups']},
                         {('d1', 'd2'), ('t1', 't2'), ('zunder', 'asurface')})
        self.assertNotIn('d1', report['variants'], 'pure ie/e is not a tone change')
        self.assertEqual(set(report['variants']['t1']['recorded']), {'tiex', 'tev'})
        self.assertEqual(core, before, 'source spellings and glosses must remain intact')


if __name__ == '__main__':
    unittest.main()
