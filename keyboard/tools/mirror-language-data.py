"""Mirror the signed Android feed from the release workspace to Gitee."""
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

REPOSITORY = 'luggroo/bizic-dictionary'
TAG = 'language-data-v1'
API = f'https://gitee.com/api/v5/repos/{REPOSITORY}'
DOWNLOAD = f'https://gitee.com/{REPOSITORY}/releases/download/{TAG}'
CHANNELS = [f'data-v1-{edition}-{kind}' for edition in ('academy', 'keyboard')
            for kind in ('handwriting', 'typing')]


def request(method, path='', **kwargs):
    # Confine the publishing credential to this exact API origin.
    response = requests.request(method, API + path, timeout=(15, 120), allow_redirects=False,
                                headers={'Authorization': 'token ' + os.environ['GITEE_RELEASE_TOKEN']},
                                **kwargs)
    if 300 <= response.status_code < 400:
        raise RuntimeError('Unexpected redirect from Gitee publishing API')
    return response


def release_branch():
    response = request('GET')
    response.raise_for_status()
    default = response.json().get('default_branch')
    if default:
        return default
    branches = request('GET', '/branches')
    branches.raise_for_status()
    existing = branches.json()
    if existing:
        return existing[0]['name']

    # Gitee requires a commit to tag. Seed only its data branch on an empty repository.
    branch = 'android-language-data'
    with tempfile.TemporaryDirectory() as work:
        subprocess.run(['git', 'init', '-q', '-b', branch], cwd=work, check=True)
        Path(work, 'README.md').write_text('# Android 语言资料\n\n联网版的签名资料包见本仓库的 Releases。\n',
                                           encoding='utf-8')
        subprocess.run(['git', 'add', 'README.md'], cwd=work, check=True)
        subprocess.run(['git', '-c', 'user.name=Language data publisher',
                        '-c', 'user.email=language-data@users.noreply.github.com',
                        'commit', '-qm', 'Initialize the Android language data mirror'], cwd=work, check=True)
        credential = ('!f() { if test "$1" = get; then '
                      'printf "username=luggroo\\npassword=%s\\n" "$GITEE_RELEASE_TOKEN"; fi; }; f')
        subprocess.run(['git', '-c', 'credential.helper=', '-c', f'credential.helper={credential}',
                        '-c', 'http.followRedirects=false', 'push', f'https://gitee.com/{REPOSITORY}.git',
                        f'HEAD:refs/heads/{branch}'], cwd=work, check=True,
                       env={**os.environ, 'GIT_TERMINAL_PROMPT': '0'})
    return branch


def release_id():
    response = request('GET', f'/releases/tags/{TAG}')
    if response.status_code != 404:
        response.raise_for_status()
        release = response.json()
        if release:
            return int(release['id'])
    response = request('POST', '/releases', data={
        'tag_name': TAG, 'target_commitish': release_branch(), 'name': 'Android 语言资料',
        'body': '四个联网版使用的签名资料包和校验清单。', 'prerelease': 'true',
    })
    response.raise_for_status()
    return int(response.json()['id'])


def verify_download(path):
    # Check the same anonymous URL used by the APK, including the actual ZIP bytes.
    with requests.get(f'{DOWNLOAD}/{path.name}', stream=True, timeout=(15, 120)) as response:
        if response.status_code == 404:
            return False
        response.raise_for_status()
        digest = hashlib.sha256()
        size = 0
        expected_size = path.stat().st_size
        for chunk in response.iter_content(256 * 1024):
            size += len(chunk)
            if size > expected_size:
                return False
            digest.update(chunk)
    with path.open('rb') as file:
        return size == path.stat().st_size and digest.digest() == hashlib.file_digest(file, 'sha256').digest()


def publish(folder):
    archives = [folder / (channel + '.zip') for channel in CHANNELS]
    manifests = [path.with_suffix('.json') for path in archives]
    patches = []
    segments = []
    for archive, manifest in zip(archives, manifests):
        metadata = json.loads(manifest.read_bytes())
        fields = metadata['record'].split()
        files = [archive]
        if 'delta' in metadata:
            patch = archive.with_suffix('.delta')
            _, size, expected = metadata['delta'].split()
            with patch.open('rb') as file:
                if int(size) != patch.stat().st_size or hashlib.file_digest(file, 'sha256').hexdigest() != expected:
                    raise ValueError(f'Delta and signed manifest differ: {patch.name}')
            patches.append(patch)
            files.append(patch)
        if metadata.get('segments') == '1':
            for payload in files:
                block = 1024 * 1024
                if payload.stat().st_size <= block:
                    continue
                with payload.open('rb') as source:
                    for index in range((payload.stat().st_size + block - 1) // block):
                        segment = folder / f'{payload.name}.seg{index}'
                        data = source.read(block)
                        signed = segment.read_bytes()
                        if not signed.startswith(data) or not 0 < len(signed) - len(data) <= 1024:
                            raise ValueError(f'Invalid segment: {segment.name}')
                        segments.append(segment)
        with archive.open('rb') as file:
            digest = hashlib.file_digest(file, 'sha256').hexdigest()
        if len(fields) != 4 or fields[0] != archive.stem or int(fields[2]) != archive.stat().st_size or fields[3] != digest:
            raise ValueError(f'Archive and signed manifest differ: {archive.name}')

    endpoint = f'/releases/{release_id()}/attach_files'
    existing = attachments(endpoint)
    def publish_file(path):
        asset = existing.get(path.name)
        for attempt in range(3):
            try:
                if attempt:
                    # A lost POST response does not mean the upload failed.
                    asset = attachments(endpoint).get(path.name)
                upload(endpoint, path, asset, attempt)
                return
            except (requests.ConnectionError, requests.Timeout, requests.HTTPError) as error:
                if isinstance(error, requests.HTTPError) and error.response.status_code not in (408, 429, 500, 502, 503, 504):
                    raise
                if attempt == 2:
                    raise
                print(f'Retrying {path.name} after {type(error).__name__}', flush=True)
                time.sleep(5 * (attempt + 1))

    # Each edition has its own signed manifest. Finish the missing edition
    # first, leaving other editions untouched until their turn.
    for archive in sorted(archives, key=lambda path: path.name in existing):
        related = [path for path in patches + segments if path.name.startswith(archive.stem + '.')]
        if archive.name not in existing:
            publish_file(archive)
        with ThreadPoolExecutor(max_workers=3) as pool:
            list(pool.map(publish_file, related))
        if archive.name in existing:
            publish_file(archive)
        publish_file(archive.with_suffix('.json'))


def attachments(endpoint):
    existing = {}
    page = 1
    while True:
        response = request('GET', endpoint, params={'page': page, 'per_page': 100})
        response.raise_for_status()
        batch = response.json()
        if not batch or all(asset['name'] in existing for asset in batch):
            break
        existing.update({asset['name']: asset for asset in batch})
        if len(batch) < 100:
            break
        page += 1
    return existing


def send_attachment(endpoint, path, attempt):
    # Stream the file and read early HTTP errors even if the peer stops accepting
    # the body. Slow down on retries. No redirects, token in stdin only.
    rate = ('1M', '512K', '256K')[attempt]
    # Large uploads were still progressing when the fixed six-minute
    # deadline expired. Budget 8 KiB/s plus setup and response time.
    timeout = max(360, 120 + (path.stat().st_size + 8191) // 8192)
    print(f'Uploading {path.name} at up to {rate}/s, deadline {timeout}s', flush=True)
    result = subprocess.run([
        'curl', '--disable', '--silent', '--show-error', '--http1.1',
        '--connect-timeout', '20', '--max-time', str(timeout), '--speed-limit', '1024',
        '--speed-time', '45', '--limit-rate', rate, '--header', '@-',
        '--form', f'file=@{path.name}', '--output', os.devnull,
        '--write-out', '%{http_code} %{size_upload}', API + endpoint,
    ], cwd=path.parent, input="Authorization: token " + os.environ['GITEE_RELEASE_TOKEN'] + "\n",
        text=True, stdout=subprocess.PIPE)
    if result.returncode:
        raise requests.ConnectionError(f'curl exited {result.returncode} on {path.name} ({result.stdout})')
    status, sent = result.stdout.split()
    if not 200 <= int(status) < 300:
        response = requests.Response()
        response.status_code = int(status)
        raise requests.HTTPError(f'Gitee HTTP {status} for {path.name} after {sent} bytes', response=response)


def upload(endpoint, path, asset, attempt):
    if asset:
        if asset['size'] == path.stat().st_size and verify_download(path):
            return
        request('DELETE', f"{endpoint}/{int(asset['id'])}").raise_for_status()
    send_attachment(endpoint, path, attempt)
    if not verify_download(path):
        raise ValueError(f'Public Gitee download differs from the signed release: {path.name}')
    print('Verified', path.name, flush=True)


if __name__ == '__main__':
    publish(Path(sys.argv[1]))
