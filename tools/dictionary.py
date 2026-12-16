"""Materialize only locked upstream inputs, preserving the original relative paths."""
import argparse
import os
import pinned
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
LOCK = ROOT / 'dictionary.lock.json'
CACHE = ROOT / '.cache/dictionary'
SOURCE = (str(Path(os.environ['BIZIC_SOURCES']) / 'bizic-dictionary') if os.environ.get('BIZIC_SOURCES')
          else 'https://github.com/luggroo/bizic-dictionary.git')


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def inputs(lock):
    files = lock['files']
    if sorted(set(files)) != files or not re.fullmatch('[0-9a-f]{40}', lock['commit']):
        raise ValueError('Invalid dictionary lock')
    for name in files:
        path = ROOT / name
        if (path.resolve() != path or '..' in path.parts or not path.is_relative_to(ROOT)
                or name.startswith(('/', '.')) or '\\' in name or ':' in name):
            raise ValueError(name)
    ignored = subprocess.check_output(['git', 'check-ignore', '-z', '--stdin'], cwd=ROOT,
                                      input=''.join(p + '\0' for p in files).encode()).decode().split('\0')
    if set(files) != set(filter(None, ignored)):
        raise ValueError('All dictionary inputs must be ignored and untracked')
    return files


def blob_id(blob):
    return hashlib.sha1(b'blob %d\0' % len(blob) + blob).hexdigest()


def fetch(lock, research=False):
    files = inputs(lock)
    if research:
        files = inputs(dict(lock, files=sorted(files + lock.get('research', []))))
    if 'assets' in lock:
        if set(files).intersection(pinned.outputs(lock['assets'])):
            raise ValueError('Two owners for one path')
        pinned.materialize(lock['assets'])
    sha = lock['commit']
    cache = CACHE / sha
    cache.parent.mkdir(parents=True, exist_ok=True)
    repo = ['--git-dir', str(cache)]
    if not cache.exists() or subprocess.call(['git', *repo, 'cat-file', '-e', sha + '^{commit}'], stderr=subprocess.DEVNULL):
        # Separate concurrent first builds until the complete object store is available.
        with tempfile.TemporaryDirectory(dir=cache.parent) as tmp:
            stage = Path(tmp) / 'objects.git'
            git('init', '--bare', '-q', str(stage))
            git('--git-dir', str(stage), 'fetch', '--no-tags', '--depth=1', SOURCE, sha)
            try:
                stage.rename(cache)
            except OSError:
                if not cache.is_dir():
                    raise
                git(*repo, 'cat-file', '-e', sha + '^{commit}')
    tree = {}
    for line in git(*repo, 'ls-tree', '-rz', sha).decode().split('\0'):
        if line:
            meta, name = line.split('\t', 1)
            if meta.startswith('100644 blob '):
                tree[name] = meta.split()[-1]
    missing = set(files) - tree.keys()
    if missing:
        raise ValueError(f'Missing upstream inputs: {sorted(missing)}')
    for name in files:
        dest = ROOT / name
        oid = tree[name]
        if dest.exists() and blob_id(dest.read_bytes()) == oid:
            continue
        blob = git(*repo, 'cat-file', 'blob', oid)
        if blob_id(blob) != oid:
            raise ValueError('Corrupt cached input ' + name)
        dest.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
            tmp.write(blob)
        Path(tmp.name).chmod(0o644)
        Path(tmp.name).replace(dest)
    print(f'{len(files)} dictionary inputs at {sha}')


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--pin', type=Path, help='Update from a full, trusted dictionary checkout')
    cli.add_argument('--research', action='store_true', help='Also restore research inputs for source audits')
    args = cli.parse_args()
    lock = json.loads(LOCK.read_text(encoding='utf8'))
    if args.pin:
        def upstream(*git_args):
            return git('-C', str(args.pin.resolve()), *git_args).decode().strip()
        if upstream('rev-parse', '--is-shallow-repository') != 'false':
            cli.error('Content revision requires full first-parent history')
        sha = upstream('rev-parse', 'HEAD')
        parent = upstream('log', '-1', '--format=%P')
        refreshed = len(parent) == 40 and upstream('log', '-1', '--format=%s') == 'Refresh offline dictionary for ' + parent[:12]
        revision = int(upstream('rev-list', '--first-parent', '--count', parent if refreshed else sha))
        lock.update(commit=sha, contentRevision=revision, refreshed=refreshed)
    fetch(lock, args.research or args.pin)
    if args.pin:
        LOCK.write_text(json.dumps(lock, indent=2, ensure_ascii=False) + '\n', encoding='utf8')


if __name__ == '__main__':
    main()
