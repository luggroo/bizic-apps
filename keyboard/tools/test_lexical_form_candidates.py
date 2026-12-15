"""Verify source-scoped keyboard candidates and retained candidate decisions."""
import gzip
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

from build_platform_lexicon import scope_reviewed_glosses


ROOT = Path(__file__).resolve().parents[2]


class LexicalFormCandidates(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with gzip.open(ROOT / 'site/dictionary.json.gz', 'rt') as stream:
            dictionary = json.load(stream)
        ids = {'stedt-rn-288642', 'stedt-rn-289261', 'stedt-rn-288711', 'stedt-rn-289230'}
        cls.originals = {word['id']: word for word in dictionary['words'] if word['id'] in ids}
        response = subprocess.check_output(
            ['node', str(ROOT / 'keyboard/tools/site_spellings.cjs'), str(ROOT / 'site')],
            input=json.dumps(dict(entries=list(cls.originals.values()),
                                  includeAlternatives=True, splitLexicalForms=True)).encode())
        cls.result = json.loads(response)

    def test_distinct_forms_receive_independent_candidates(self):
        display = self.result['display']
        self.assertEqual(['sir'], display['stedt-rn-288642']['ye'])
        self.assertEqual(['sirkarcar'], display['stedt-rn-288642--form-2']['ye'])
        self.assertEqual(['diefkaflaf'], display['stedt-rn-289261']['ye'])
        self.assertEqual(['caxhox'], display['stedt-rn-289261--form-2']['ye'])
        self.assertEqual(['barbux'], display['stedt-rn-288711']['ye'])
        self.assertEqual(['karbur'], display['stedt-rn-288711--form-2']['ye'])
        self.assertEqual(['muxsixarniex'], display['stedt-rn-288711--form-3']['ye'])
        for entry in self.result['entries']:
            source = entry.get('lexicalOriginalId', entry['id'])
            self.assertEqual(self.originals[source]['attestations'], entry['attestations'])
            for spelling in display[entry['id']]['ye']:
                self.assertIn(spelling, self.result['sourceDisplay'][source]['ye'])

    def test_attested_pronunciation_variants_keep_their_parent(self):
        display = self.result['display']
        self.assertEqual(['bixtiex', 'bixtiaox'], display['stedt-rn-289230']['ye'])
        self.assertNotIn('stedt-rn-289230--form-2', display)

    def test_glosses_use_current_family_and_specific_witness(self):
        with tempfile.TemporaryDirectory() as temporary:
            site = Path(temporary)
            prepared = site / 'prepared'
            (prepared / 'entries').mkdir(parents=True)
            core = dict(words=[dict(id='grass', zh='草'), dict(id='fodder', zh='草; 饲草')],
                        wordAliases={'source': 'grass', 'source--form-2': 'fodder'})
            with gzip.open(prepared / 'core.json.gz', 'wt') as stream:
                json.dump(core, stream)
            for ident, gloss in [('grass', '草'), ('fodder', '饲草')]:
                with gzip.open(prepared / f'entries/{ident}.json.gz', 'wt') as stream:
                    json.dump(dict(attestations=[dict(id='source', zh=gloss)]), stream)
            rows = {
                'source': dict(meaning='草；饲草', shortGloss='饲草',
                               frequency='17', recommended='思', aliases='旧字'),
                'source--form-2': dict(meaning='草；饲草', shortGloss='草',
                                       frequency='23', recommended='思卡擦', aliases='旧长式'),
            }
            saved = {ident: {key: row[key] for key in ('frequency', 'recommended', 'aliases')}
                     for ident, row in rows.items()}
            evidence = {ident: dict(entryId=ident, sourceId='source', sourceMeaning='草') for ident in rows}
            scope_reviewed_glosses(site, rows, evidence)
            self.assertEqual(('草', '草'), (rows['source']['meaning'], rows['source']['shortGloss']))
            self.assertEqual(('草；饲草', '饲草'),
                             (rows['source--form-2']['meaning'], rows['source--form-2']['shortGloss']))
            for ident, values in saved.items():
                self.assertEqual(values, {key: rows[ident][key] for key in values})


if __name__ == '__main__':
    unittest.main()
