"""Run with Python 3.10+ in the bizic-dictionary checkout."""

import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

here = Path(__file__).resolve().parent
dest = Path(sys.argv[1] if len(sys.argv) > 1 else "packages").resolve()
dest.mkdir(parents=True, exist_ok=True)
with TemporaryDirectory() as d:
    src = Path(d)
    subprocess.run(
        [sys.executable, "-X", "utf8", here / "build.py"],
        check=True,
        env={**os.environ, "BIZIC_OUT": d},
    )
    for target in ["iOS", "Desktop"]:
        with ZipFile(
            dest / f"Bizic-{target}-0.1.5.zip", "w", ZIP_DEFLATED, compresslevel=9
        ) as z:
            for p in sorted(src.rglob("*")):
                if p.is_file():
                    z.write(p, p.relative_to(src))
            if target == "Desktop":
                z.write(here / "default.custom.yaml", "default.custom.yaml")
            z.write(here / "README.md", "Bizic-README.md")
            z.write(here.parents[1] / "LICENSE", "Bizic-GPL-3.0.txt")
            licenses = here.parent / "shared/bundle/Assets/licenses"
            for name in ("mandarin-frequency.txt", "pypinyin-MIT.txt"):
                z.write(licenses / name, "Bizic-" + name)
