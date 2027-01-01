"""Reject web analytics in Android reader snapshots and packaged applications."""
import gzip
import io
import sys
from zipfile import ZipFile

MARKERS = (b'googletagmanager.com/', b'google-analytics.com/', b'G-Z6QPP69J5S',
           b'site-statistics-', b'statistics-frame.html', b'com/google/firebase/analytics/FirebaseAnalytics;')


def check(source):
    with ZipFile(source) as archive:
        for name in archive.namelist():
            if name.endswith('.zip'):
                check(io.BytesIO(archive.read(name)))
            elif name.endswith(('.js', '.html', '.dex', '.js.gz', '.html.gz')):
                data = archive.read(name)
                if name.endswith('.gz'):
                    data = gzip.decompress(data)
                if any(marker in name.encode() or marker in data for marker in MARKERS):
                    raise ValueError(f'Unexpected analytics in {name}')


if __name__ == '__main__':
    check(sys.argv[1])
    print('No web analytics in', sys.argv[1])
