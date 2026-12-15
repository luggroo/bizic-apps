"""Generate release ZIPs or the assets for one online APK using the same packager."""
import argparse
import gzip
import shutil
from pathlib import Path
from content_archive import ARCHIVE, inputs, load_reader, package


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reader', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('version', type=int)
    parser.add_argument('--apk', action='store_true')
    parser.add_argument('--typing-only', action='store_true')
    parser.add_argument('--keyboard-only', action='store_true')
    args = parser.parse_args()
    if args.apk:
        reader = None if args.keyboard_only else load_reader(args.reader)
        assets = package(inputs(args.typing_only, reader), args.version)
        # Gradle owns the entire generated directory, including any previous loose data.
        if args.output.exists():
            shutil.rmtree(args.output)
        for name, data in assets.items():
            if name.endswith('.gz'):  # AGP removes one gzip wrapper.
                name += '.gz'
                data = gzip.compress(data, compresslevel=0, mtime=0)
            path = args.output / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        return
    args.output.mkdir(parents=True, exist_ok=True)
    reader = load_reader(args.reader)
    for typing in (True, False):
        flavor = 'typing' if typing else 'handwriting'
        for edition, snapshot in [('keyboard', None), ('academy', reader)]:
            assets = package(inputs(typing, snapshot), args.version)
            (args.output / f'data-v1-{edition}-{flavor}.zip').write_bytes(assets[ARCHIVE])


if __name__ == '__main__':
    main()
