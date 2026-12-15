"""Derive plugin schemas from the same generated speller and keyboard settings."""

import shutil
import sys
from pathlib import Path

rime = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(rime))
from schemas import write_schemas

assets = rime.parent / "shared/bundle/Assets"
user = Path(sys.argv[1])
mixed = sys.argv[2:] == ["--mixed"]
patch = user / "default.custom.yaml"
if mixed and patch.read_bytes() != (rime / patch.name).read_bytes():
    raise SystemExit("Expected a freshly unpacked Desktop test profile.")
if not mixed and user.exists():
    raise SystemExit("Please choose a fresh output directory.")

data_dir = user / "bizic-assets"
data_dir.mkdir(parents=True)
for name in ("words", "northern-words", "ngrams", "syllable_bigrams", "syllable_senses"):
    shutil.copyfile(assets / f"{name}.tsv", data_dir / f"{name}.tsv")

# Keep the production package, user config and generated Lua modules untouched.
with patch.open("a" if mixed else "x", encoding="utf8") as file:
    if not mixed:
        print("patch:\n  schema_list:", file=file)
    for name in write_schemas(user, native=True):
        print(f"    - schema: {name}", file=file)
