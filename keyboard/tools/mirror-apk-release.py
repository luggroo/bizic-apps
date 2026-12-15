"""Copy immutable signed APKs to a versioned public Gitee release."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import os
from pathlib import Path
import re
import subprocess
import sys
import time

import requests

from apk_release_names import apk_names

REPO = 'luggroo/bizic-dictionary'
API = f'https://gitee.com/api/v5/repos/{REPO}'


def publish(tag, folder):
    if not re.fullmatch(r'v\d+\.\d+\.\d+', tag):
        raise ValueError('Invalid release tag')
    names = apk_names(tag[1:])
    sums = folder / 'SHA256SUMS'
    entries = dict((name, sha) for sha, name in
                   (line.split() for line in sums.read_text().splitlines()))
    for name in names:
        with (folder / name).open('rb') as f:
            if hashlib.file_digest(f, 'sha256').hexdigest() != entries.get(name):
                raise ValueError(f'Invalid local APK: {name}')
    # The upstream list also covers the demo ZIP, which this APK mirror omits.
    sums.write_text(''.join(f'{entries[n]}  {names[n]}\n' for n in sorted(names)))
    entries[sums.name] = hashlib.sha256(sums.read_bytes()).hexdigest()
    token = os.environ['GITEE_RELEASE_TOKEN']
    if not token:
        raise ValueError('Missing GITEE_RELEASE_TOKEN')

    def api(method, suffix, **kwargs):
        r = requests.request(method, API + suffix, headers={'Authorization': 'token ' + token},
                             allow_redirects=False, timeout=(20, 90), **kwargs)
        if r.status_code == 404 and method == 'GET' and suffix.startswith('/releases/tags/'):
            return None
        if not 200 <= r.status_code < 300:
            raise RuntimeError(f'Gitee {method} {suffix}: HTTP {r.status_code}')
        return r.json()

    rel = api('GET', '/releases/tags/' + tag)
    if not rel:
        branch = api('GET', '')['default_branch']
        rel = api('POST', '/releases', data=dict(tag_name=tag, target_commitish=branch,
                  name=f'毕兹辞谱 {tag}', body=f'Android APK · https://github.com/luggroo/bizic-apps/releases/tag/{tag}'))
    endpoint = f"/releases/{int(rel['id'])}/attach_files"

    def upload(name):
        # Large APKs can take over an hour on a slow mirror. Detect a stalled
        # connection separately from the deadline for a progressing transfer.
        timeout = max(360, 120 + (folder / name).stat().st_size // 8192)
        public_name = names.get(name, name)
        for attempt in range(3):
            present = any(a['name'] == public_name for a in api('GET', endpoint, params={'per_page': 100}))
            if not present:
                print(f'Upload {name} (attempt {attempt + 1})', flush=True)
                p = subprocess.run(['curl', '--disable', '-sS', '--fail', '--http1.1',
                                    '--connect-timeout', '20', '--max-time', str(timeout),
                                    '--speed-limit', '1024', '--speed-time', '60',
                                    '-H', '@-', '-H', 'Expect:', '-F', f'file=@{name};filename={public_name}',
                                    '-o', os.devnull, '-w', 'HTTP %{http_code}, %{size_upload} bytes\n',
                                    API + endpoint], cwd=folder, text=True,
                                   input='Authorization: token ' + token + '\n')
                if p.returncode:
                    print(f'Upload response unavailable or failed (curl {p.returncode})', flush=True)
            url = f'https://gitee.com/{REPO}/releases/download/{tag}/{public_name}'
            try:
                with requests.get(url, stream=True, timeout=(20, 90)) as r:
                    r.raise_for_status()
                    h = hashlib.sha256()
                    for b in r.iter_content(256 * 1024):
                        h.update(b)
                    if h.hexdigest() == entries[name]:
                        print('Verified', public_name, flush=True)
                        break
                    if present:
                        raise ValueError(f'Existing published file differs: {name}')
            except requests.RequestException as e:
                print(f'Public verification: {type(e).__name__}', flush=True)
            if attempt == 2:
                raise RuntimeError(f'Cannot verify public download: {name}')
            time.sleep(5 * (attempt + 1))

    # Serve the small typing editions early. Publish the checksum list last.
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(upload, sorted(names, key=lambda n: (folder / n).stat().st_size)))
    upload(sums.name)


if __name__ == '__main__':
    publish(sys.argv[1], Path(sys.argv[2]))
