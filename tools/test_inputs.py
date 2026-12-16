"""Regression tests for fresh checkouts after resolving the immutable inputs."""
import json
import subprocess
import unittest
from unittest import mock
from tempfile import TemporaryDirectory
from pathlib import Path
import dictionary

import pinned

ROOT = pinned.ROOT
LOCK = json.loads((ROOT / 'dictionary.lock.json').read_text(encoding='utf8'))
ASSETS = LOCK['assets']


class InputTests(unittest.TestCase):
    def test_pin_revision_from_checkout(self):
        with TemporaryDirectory() as work:
            checkout = Path(work)
            lock = checkout / 'dictionary.lock.json'
            lock.write_text('{}', encoding='utf8')
            def git(*args):
                return subprocess.check_output(['git', '-C', work, *args]).decode().strip()
            git('init', '-q')
            git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
                'commit', '-q', '--allow-empty', '-m', 'Dictionary revision')
            with mock.patch.object(dictionary, 'LOCK', lock), mock.patch.object(dictionary, 'fetch') as fetch, \
                    mock.patch('sys.argv', ['dictionary.py', '--pin', work]):
                dictionary.main()
            expected = dict(commit=git('rev-parse','HEAD'), contentRevision=1, refreshed=False)
            self.assertEqual(json.loads(lock.read_text(encoding='utf8')), expected)
            fetch.assert_called_once_with(expected, checkout)

    def test_locked_outputs(self):
        pinned.materialize(ASSETS)
        for name in pinned.outputs(ASSETS):
            self.assertTrue(pinned.path(name).is_file(), name)

    def test_citation_integrity(self):
        line = json.dumps(dict(id='one', legacyPath='md', scope='grammar-only', fragment='example')).encode()
        ref = b'{{evidence:one}}'
        self.assertEqual(pinned.render('md', ref, line), b'example')
        with self.assertRaises(KeyError):
            pinned.render('md', ref, b'')
        with self.assertRaises(ValueError):
            pinned.render('other', ref, line)
        with self.assertRaises(ValueError):
            pinned.render('md', b'', line)

    def test_bad_paths_and_hashes(self):
        for name in ('../bad', '/tmp/bad', '.git/config', 'x/../bad', 'a:b'):
            with self.assertRaises(ValueError):
                pinned.path(name)
        with self.assertRaises(ValueError):
            pinned.verify(b'changed', '0' * 64, 'fixture')

    def test_no_experiments(self):
        tracked = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split(chr(0))
        forbidden = ('docs/translation-examples/', 'docs/translation-runs/', 'docs/translate-tujia-skill-evaluation.',
                     'site/translation-pdfs/', 'site/translation-runs/')
        self.assertFalse([name for name in tracked if name.startswith(forbidden)])

        self.assertFalse(set(LOCK['files'] + LOCK['research']).intersection(tracked))
        self.assertFalse([name for name in LOCK['files'] if name.startswith(('docs/', 'research/'))])
        for path in ('site/index.html', 'site/en/index.html'):
            self.assertNotIn('site-bootstrap-data', pinned.path(path).read_text(encoding='utf8'))


if __name__ == '__main__':
    unittest.main()
