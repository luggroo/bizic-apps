"""One language ZIP format for online APKs and signed updates."""
import io
import re
import subprocess
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from prepare_keyboard_assets import asset_files
from prepare_learning_assets import BRANDING, android_ime_index, read_android_snapshot

GRAMMAR = {
    'grammar-reviewed-data.js': 'GRAMMAR_YE_FORMS REVIEWED_GRAMMAR GRAMMAR_ANCHORS GRAMMAR_LEGACY_CHAPTERS',
    'grammar-data.js': 'GRAMMAR_PARTS GRAMMAR_ROWS GRAMMAR_REVIEWED GRAMMAR',
    'grammar-xiaren-data.js': 'window.GRAMMAR_XIAREN',
    'grammar-reviewed-i18n.js': 'UI_TRANSLATIONS',
}
DATA = re.compile(r'[a-zA-Z0-9_-]+\.tsv|candidate-previews/[0-9]+\.json|ime-dictionary/[a-z0-9-]+\.(?:tsv|json)'
                  r'|learning/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_.-]+\.json(?:\.gz)?')
ARCHIVE = 'content-v1.zip'
INDEX = 'content-v1.idx'


def load_reader(folder):
    reader = read_android_snapshot(folder / 'learning.zip', folder / 'learning.sha256', BRANDING)
    required = set(GRAMMAR) | {'prepared/home.json.gz', 'prepared/word-search.json.gz',
                               'prepared/corpus.json.gz', 'prepared/corpus-index.json.gz'}
    if missing := required.difference(reader):
        raise ValueError(f'Reader is missing language data: {sorted(missing)}')
    return reader


def inputs(typing, reader=None):
    keyboard, _ = asset_files(typing)
    if reader is not None:
        keyboard.update(android_ime_index(reader, keyboard))
        keyboard.update({'learning/' + name: data for name, data in reader.items()})
    return keyboard


def package(files, version):
    """Return the ZIP, local-header offsets for direct APK reads, and static assets."""
    output = io.BytesIO()
    static = {}
    with ZipFile(output, 'w') as target:
        # Fixed timestamps keep independent builds byte-identical.
        target.writestr(ZipInfo('version'), str(version), compress_type=ZIP_DEFLATED)
        for name, data in sorted(files.items()):
            relative = name.removeprefix('learning/')
            grammar = GRAMMAR.get(relative) if name.startswith('learning/') else None
            if grammar:
                data = subprocess.run(['node', Path(__file__).with_name('grammar-update.cjs'), *grammar.split()],
                                      input=data, capture_output=True, check=True).stdout
                name += '.json'
            elif name.startswith('learning/spelling-converter/') and relative in files:
                if files[relative] != data:
                    raise ValueError(f'Inconsistent spelling converter: {name}')
                continue
            elif not DATA.fullmatch(name):
                static[name] = data
                continue
            target.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)
        index = offsets(target)
    return {ARCHIVE: output.getvalue(), INDEX: index, **static}


def offsets(archive):
    return ''.join(f'{item.header_offset}\t{item.filename}\n' for item in archive.infolist()).encode('ascii')
