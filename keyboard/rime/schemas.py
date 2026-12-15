"""Both Rime adapters use the same key handling, segmentation and candidate menu."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from language_rules import IPA


def write_schemas(out, native=False):
    codes = {**IPA["codes"], **IPA["shift"]}
    modes = []
    for suffix, title in [
        ("", "调号"),
        ("_ye", "叶式"),
        ("_phone", "音标词典"),
        ("_ipa", "IPA 直打"),
    ]:
        direct = suffix == "_ipa"
        mode = ("bizic_native" if native else "bizic") + suffix
        modes.append(mode)
        if native:
            title = "原生 · " + title
            translator = "bizic_translator"
        else:
            translator = "lua_translator@*" + ("bizic_direct" if direct else "bizic_lookup")
        letters = "abcdefghijklmnopqrstuvwxyz"
        initials = letters + ("".join(sorted({key[0] for key in codes} - set(letters))) if direct else "-")
        alphabet = initials + ("12345~:|" if direct else "")
        # The digits are tones in direct IPA, not candidate labels.
        menu = 'page_size: 8\n  alternative_select_labels: ["", "", "", "", "", "", "", ""]' if direct else "page_size: 6"
        navigation = """
    - { when: has_menu, accept: Tab, send: Down }
    - { when: has_menu, accept: Shift+Tab, send: Up }""" if direct else ""
        (out / (mode + ".schema.yaml")).write_text(f'''# coding: utf-8
schema:
  schema_id: {mode}
  name: "土家语 · {title}"
  version: "0.1.5"
  author: [luggroo]
switches:
  - name: ascii_mode
    reset: 0
    states: [土, 英]
engine:
  processors:
    - ascii_composer
    - speller
    - key_binder
    - selector
    - navigator
    - express_editor
  segmentors: [ascii_segmentor, abc_segmentor, fallback_segmentor]
  translators:
    - {translator}
menu:
  {menu}
speller:
  alphabet: "{alphabet}"
  initials: "{initials}"
  delimiter: ""
ascii_composer:
  switch_key:
    Shift_L: noop
    Shift_R: noop
    Caps_Lock: clear
key_binder:
  bindings:
    - {{ when: has_menu, accept: comma, send: Page_Up }}
    - {{ when: has_menu, accept: period, send: Page_Down }}{navigation}
''', encoding='utf-8')
    return modes
