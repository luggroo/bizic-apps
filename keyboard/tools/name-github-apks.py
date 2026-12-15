"""Keep stable APK URLs and provide exact Unicode filenames inside verified ZIPs."""
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

from apk_release_names import apk_names

REPO = 'luggroo/bizic-apps'


def gh(*args):
    return subprocess.check_output(['gh', *map(str, args)], text=True)


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def wrap(apk, name):
    path = apk.with_suffix('.apk.zip')
    with zipfile.ZipFile(path, 'w') as z, apk.open('rb') as src:
        with z.open(zipfile.ZipInfo(name), 'w') as dst:
            shutil.copyfileobj(src, dst)
    with zipfile.ZipFile(path) as z:
        assert z.namelist() == [name]
        with z.open(name) as member:
            if hashlib.file_digest(member, 'sha256').hexdigest() != digest(apk):
                raise ValueError(f'Damaged APK inside {path.name}')
    return path


def publish(tag, folder):
    if not re.fullmatch(r'v\d+\.\d+\.\d+', tag):
        raise ValueError('Invalid tag')
    endpoint = f'repos/{REPO}/releases/tags/{tag}'
    def assets():
        return {a['name']: a for a in json.loads(gh('api', endpoint))['assets']}
    original = assets()
    names = apk_names(tag[1:])
    gh('release', 'download', tag, '-R', REPO, '-D', folder, '-p', '*.apk', '-p', 'SHA256SUMS')
    sums = {name: sha for sha, name in (s.split() for s in (folder/'SHA256SUMS').read_text().splitlines())}
    expected = {}
    for filename, label in names.items():
        apk = folder/filename
        checksum = 'sha256:' + digest(apk)
        if checksum != 'sha256:' + sums[filename] or checksum != original[filename]['digest']:
            raise ValueError(f'Upstream APK checksum mismatch: {filename}')
        expected[filename] = (label, checksum)
        archive = wrap(apk, label)
        ziplabel = label + '.zip'
        zipped = 'sha256:' + digest(archive)
        expected[archive.name] = (ziplabel, zipped)
        if archive.name not in original:
            gh('release', 'upload', tag, '-R', REPO, f'{archive}#{ziplabel}')
        elif original[archive.name]['digest'] != zipped:
            raise ValueError(f'Existing ZIP differs: {archive.name}')
        for n in (filename, archive.name):
            if n in original and original[n]['label'] != expected[n][0]:
                gh('api', '-X', 'PATCH', f"repos/{REPO}/releases/assets/{original[n]['id']}",
                   '-f', 'label=' + expected[n][0])
    final = assets()
    for n, (label, sha) in expected.items():
        if (final[n]['label'], final[n]['digest'], final[n]['state']) != (label, sha, 'uploaded'):
            raise ValueError(f'Published asset failed verification: {n}')
    print(f'Verified {len(expected)} APK and ZIP assets for {tag}')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as directory:
        publish(sys.argv[1], Path(directory))
