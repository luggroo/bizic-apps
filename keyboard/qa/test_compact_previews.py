"""Host tests for the bundled-only, lossless candidate-preview wire format."""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from compact_previews import compact_with_fields, preview_ids, restore_previews


def dump(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()


class CompactPreviews(unittest.TestCase):
    def test_exact_round_trip_and_legacy_fallback(self):
        ordinary = ['canonical', 'á', 'af', 'a³⁵', '阿', '义']
        alternate_ipa = ['other-canonical', 'á', 'af', 'a²¹', '阿', '义']
        mismatch = ['other', 'á', 'af', '', '阿', '其他']
        no_donor = ['no', '', '', 'ŋa³⁵', '', '我']
        # Donors reside in a different shard. The native ID is deterministic,
        # and a changed canonical link or IPA is not accidentally overwritten.
        source = {
            'candidate-previews/0.json': dump({'z': ordinary, 'a': ordinary, 'old': mismatch}),
            'candidate-previews/1.json': dump({'form:af': [alternate_ipa, ordinary, no_donor],
                                              'ipa:ŋa³⁵:我': no_donor + [alternate_ipa],
                                              'form:none': [no_donor],
                                              'ipa:none:无': no_donor}),
            'version': b'101',
        }
        original = dict(source)
        native = {'a': ('á', 'af', '阿', '义'), 'z': ('á', 'af', '阿', '义'),
                  'old': ('á', 'af', '阿', '不同')}
        packed = compact_with_fields(source, native)
        self.assertEqual(source, original)
        first = json.loads(packed['candidate-previews/0.json'])
        second = json.loads(packed['candidate-previews/1.json'])
        self.assertEqual(first, {'a': ['canonical', 'a³⁵'], 'z': ['canonical', 'a³⁵'], 'old': mismatch})
        self.assertEqual(second['form:af'], {'v2': [['a', 'other-canonical', 'a²¹'],
                                                  ['a', 'canonical', 'a³⁵'], no_donor]})
        self.assertEqual(second['ipa:ŋa³⁵:我'], {'v2': [no_donor, ['a', 'other-canonical', 'a²¹']]})
        self.assertEqual(second['form:none'], [no_donor])
        self.assertEqual(second['ipa:none:无'], no_donor)
        self.assertEqual(preview_ids(packed), {'a', 'z', 'old'})
        self.assertEqual(restore_previews(packed, native), source)
        self.assertEqual(restore_previews(source, {}), source)
        self.assertEqual(packed['version'], b'101')

    def test_unresolved_reference_fails(self):
        for value in ({'word': ['article', 'ŋa³⁵']},
                      {'form:x': {'v2': [['missing', 'article', 'ŋa³⁵']]}},
                      {'ipa:x:y': {'v2': [['missing', 'article', '']]}}):
            with self.subTest(value=value), self.assertRaises(ValueError):
                restore_previews({'candidate-previews/0.json': dump(value)}, {})

    def test_invalid_shape_fails(self):
        for value in ({'word': ['article']}, {'form:x': {'v2': []}},
                      {'ipa:x:y': {'v2': [['article', 'ŋa³⁵']]}},
                      {'form:x': {'v2': [['missing', 'article', '']], 'extra': []}}):
            with self.subTest(value=value), self.assertRaises(ValueError):
                restore_previews({'candidate-previews/0.json': dump(value)}, {})

    def test_duplicate_json_keys_fail(self):
        with self.assertRaises(ValueError):
            restore_previews({'candidate-previews/0.json': b'{"x":[],"x":[]}'}, {})


if __name__ == '__main__':
    unittest.main()
