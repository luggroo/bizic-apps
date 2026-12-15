"""Run real key events after deploying these schemas. Arguments: probe, shared_data_dir, user_data_dir."""

import json
import re
import string
import subprocess
from pathlib import Path
import sys

cases = []


def check_stderr(stderr):
    # Squirrel's Lua plugin logs its registration before glog is initialized.
    # There is no global rime.lua in our profile. Schemas load their own Lua.
    if sys.platform == "darwin":
        stderr = re.sub(
            r"^WARNING: Logging before InitGoogleLogging\(\) is written to STDERR\n"
            r"I\d{8} [\d:.]+ 0x[0-9a-f]+ modules\.cc:\d+\] registering components from module 'lua'\.\n"
            r"I\d{8} [\d:.]+ 0x[0-9a-f]+ modules\.cc:\d+\] rime\.lua info: rime\.lua should be "
            r"either in the rime user data directory or in the rime shared data directory\n",
            "", stderr, count=1,
        )
    if stderr:
        raise RuntimeError(stderr)


def add(schema, rows):
    for line in rows.strip().splitlines():
        key, expected, *comments = line.split("|")
        cases.append((schema, key.replace("!", chr(124)), expected, comments))


add(
    "bizic",
    """
ngaf|ngá|我
nga|ngá|我
wo|ngá|我
ga|gá|吃
gaf|gá|吃|gá-lie
chi|gá|吃
chifan|zǐ gá|吃饭|zǐyě
hecha|ácèhǔ|喝茶
hejiu|ré hǔ|喝酒
chidongxi|yě gá|吃东西
chirou|sǐ gá|吃肉‹组›
chiyu|sóng gá|吃鱼‹组›
chizhurou|zīsǐgá|zīsǐyě
heshui|cěhǔ|喝水|河水
herou|herou
mairou|sǐ pū|买肉‹组›|卖肉‹组›
maiyu|sónglǔ|卖鱼|买鱼‹组›
maiji|rǎlǔ|卖鸡|买鸡‹组›
maima|mápū|买马|卖马‹组›
kandianshi|diánsí bà|看电视‹组›
kandianying|diányīn bà|看电影‹组›
xiexin|xín á|写信‹组›
maimi|zǐhxě pū|买米‹组›|卖米‹组›
maichai|kǎlǔ|卖柴|买柴‹组›
kanshu|cīpū bà|看书|砍树
chizhou|kābiēliē gá|吃粥‹组›
jianjidan|rǎliě tá|煎鸡蛋‹组›
zhujidan|rǎliě ló|煮鸡蛋‹组›
chaobaicai|bécāi cào|炒白菜‹组›
zhaipingguo|pǐn'gò tié|摘苹果‹组›
zhongyumi|bāobū diàn|种玉米‹组›
zhongmianhua|miǎnhuǎ diàn|种棉花‹组›
yangniu|wú lòng|养牛‹组›
guanchuanghu|liáncuān xiǎn|关窗户‹组›
beichai|kǎ wò|背柴‹组›
zuodoufu|diēhī rī|做豆腐‹组›
xikuzi|kǔ zá|洗裤子‹组›
xipingguo|pǐn'gò wō|洗苹果‹组›
chitang|cěpǔ|池塘
chuanshui|chuanshui
chirou-hu|sǐ gá-hu|吃肉‹组› · 快要
chiroulie|sǐ gá-lie|吃肉‹组› · 了
chirouzzlie|sǐ gá-lie|吃肉‹组› · 了
chirou-bo-la|sǐ gá-bola|吃肉‹组› · 过
xiexin-ma|xín á-ma|写信‹组› · ……的人
mairoulie|sǐ pū-lie|买肉‹组›|sǐ lǔ-lie|卖肉‹组›
maiyu-lie|sónglǔ-lie|卖鱼 · 了|买鱼‹组› · 了
chifan-lie|zǐ gá-lie|吃饭 · 了
chidongxi-hu|yě gá-hu|吃东西 · 快要
kanshu-lie|cīpū bà-lie|看书 · 了|砍树 · 了
gaf-|gá-liao|过了|快要
gahu|gá-hu|快要
galie|gá-lie|了
gaf-hu|gá-hu|快要
gafzzhu|gá-hu|快要
gaf-bo-la|gá-bola|过
ga-ji-liao|gá-ji-liao|了
gaf-ma|gá-ma|……的人
gaf-mo|gá mǒ|同时
chi-zo|gá-zo|地方
-hu|-hu|快要
ga2|gǎ
ngaf-|ngaf-
""",
)
add(
    "bizic_ye",
    """
ngaf|ngaf|我
chidongxi|yer gaf|吃东西
chirou|sir gaf|吃肉‹组›
chirou-hu|sir gaf-hux|sir gaf-hur|吃肉‹组› · 快要
chirou-ji-liao|sir gaf-jix-liaox|sir gaf-jir-liaor
chi|gaf|吃
gaf-lie2|gaf-lier
ga-hu|gaf-hux|gaf-hur
ga-ji-liao|gaf-jix-liaox|gaf-jir-liaor
""",
)
add(
    "bizic_phone",
    """
ngaf|ŋa³⁵|我
wo|ŋa³⁵|我
duf|tu³⁵|毒
bav|pa⁵³|看
kan|pa⁵³|看
bav-lie|pa⁵³liɛ⁵⁵|了
yif|ji³⁵|走
chidongxi|jɤ²¹ ka³⁵|吃东西
chirou|sɿ²¹ ka³⁵|吃肉‹组›
chirou-lie|sɿ²¹ ka³⁵liɛ⁵⁵|吃肉‹组› · 了|sɿ²¹ ka³⁵liɛ²¹
gaf-lie|ka³⁵liɛ⁵⁵|了
gaflie|ka³⁵liɛ⁵⁵|了
gaf-bo-la|ka³⁵pɔ⁵⁵la⁵⁵|过
gaf-ji-liao|ka³⁵tɕi⁵⁵liau⁵⁵|了
gaf-mo|ka³⁵ mɔ²¹|同时
gaf|ka³⁵|吃
chi|ka³⁵|吃
chifan|tsɿ²¹ ka³⁵|吃饭
""",
)
add(
    "bizic_ipa",
    """
n|n|ng|nj|ng:
n>|ŋ
n]]|ȵ
n]][|ŋ
n]]]|ŋ̍
ng>|ŋ̍
ts>|tsʰ
tj>|tɕʰ
nga35n>|ŋa³⁵ŋ
nga35n]]|ŋa³⁵ȵ
n!g>|nɣ
ng<|n|nj
nga35|ŋa³⁵
ngazzdzzg|ŋa³⁵
e|e|ɛ|ə|ɤ
ee~|ɛ̃
?|ʔ|?h
?>|ʕ
?h|ʕ
?h<|ʔ|?h
?!h|ʔh
?a21|ʔa²¹
?ha13|ʕa¹³
nga35?h|ŋa³⁵ʕ
qq|qq
qh|qh
ae|æ
a53|a⁵³
a51|a⁵¹
zz|zz|zza|zzs|zzd|zzf|zzg
^h|ʰ
nga24|ŋa²⁴
tjha55|tɕʰa⁵⁵
sjih21|ɕɨ²¹
Cih21|ɕɨ²¹
c>|ɕ|sj / C
s>|ɕ|sj / C
s]]|ʂ
S|ʂ
h]]|ʰ|^h
nja51|ȵa⁵¹
ngazzszzf|ŋa²⁴
kha~35|kʰã³⁵
nga:55|ŋa⁵⁵
na24<|na²
n!g|nɡ
tjha55nga24|tɕʰa⁵⁵ŋa²⁴
m:|m̩
ng:|ŋ̍
nga24sa55|ŋa²⁴sa⁵⁵
hhuy213|ħʉ²¹³
nga24nga35|ŋa²⁴ŋa³⁵
""",
)
if sys.argv[1:] == ["--cases"]:
    print(json.dumps(cases, ensure_ascii=False))
    sys.exit(0)

result = subprocess.run(
    sys.argv[1:],
    input="".join(f"{m} {k}\n" for m, k, _, _ in cases),
    text=True,
    capture_output=True,
    check=True,
)
check_stderr(result.stderr)
for (m, k, expected, comments), line in zip(
    cases, result.stdout.splitlines(), strict=True
):
    before, actual = line.rsplit("\t=", 1)
    assert " · 组合" not in before, before
    if k in ("maiyu", "maiji", "maima", "maichai"):
        assert before.count("‹组›") == 1 and before.count("\t") == 2, before
        assert "‹组›" not in before.split("\t")[1], before
    if k in ("chizhurou", "chifan", "hecha", "chidongxi", "kanshu", "chifan-lie"):
        assert "‹组›" not in before and "↗" not in before, before
    if k in (
        "chidongxi",
        "hecha",
        "hejiu",
        "chifan",
        "chirou",
        "chiyu",
        "xiexin",
    ):
        assert before.count("\t") == (2 if k == "chifan" else 1), before
    if m == "bizic_phone":
        assert all("-" not in c.split("|", 1)[0] for c in before.split("\t")[1:]), before
    assert actual == expected and all(note in before for note in comments), (
        line,
        expected,
        comments,
    )
print(f"{len(cases)} cases passed")

# Check the whole shortcut table as exposed to the user on page one. Check
# every selectable row as well as the default, including after a typed syllable.
source = json.loads((Path(__file__).resolve().parents[1] /
                     "tools/data/language-rules.json").read_text(encoding="utf8"))["ipa"]
codes = {**source["codes"], **source["shift"]}
capitals = {k:v for k,v in codes.items() if k.isupper()}
assert capitals == dict(zip("CSTUZ", "ɕʂʈʊʐ", strict=True)), capitals
aliases = {}
for key, value in codes.items():
    aliases.setdefault(value, []).append(key)
assert {v:k for v,k in aliases.items() if len(k)>1} == {"ɕ":["sj","C"]}, aliases
guide = Path(__file__).with_name("README.md").read_text(encoding="utf8")
chart = guide.split("## IPA 直打键位", 1)[1].split("```")[1].split()
assert dict(zip(chart[::2], chart[1::2], strict=True)) == codes
codes.update(zip(("zza", "zzs", "zzd", "zzf", "zzg"), "¹²³⁴⁵", strict=True))
assert codes["ng"] == "ŋ" and codes["tjh"] == "tɕʰ"
letters = string.ascii_lowercase
retired = set(string.ascii_uppercase) - capitals.keys()
queries = sorted(set(letters) | retired | {k[:i] for k in codes for i in range(1, len(k)+1)})
result = subprocess.run(sys.argv[1:], text=True, capture_output=True, check=True,
                        input="".join("bizic_ipa " + key + "\n" for key in queries))
check_stderr(result.stderr)
menus = {}
for key, line in zip(queries, result.stdout.splitlines(), strict=True):
    before, actual = line.rsplit("\t=", 1)
    if key in retired:
        assert actual in ("", key) and "\t" not in before, line
        continue
    assert actual == codes.get(key, key), line
    rows = [item.split("|", 1) for item in before.split("\t")[1:]]
    assert len(rows) == len(dict(rows)), line
    menus[key] = dict(rows)
for key, value in codes.items():
    for length in range(1, len(key) + 1):
        prefix = key[:length].lower()
        hints = menus[prefix][value].strip().split(" / ")
        assert key in hints, (key, prefix, value, hints)
assert list(menus["n"]) == ["n", "ŋ", "ȵ", "ŋ̍"]
assert menus["n"]["ŋ"].strip() == "ng" and menus["n"]["ȵ"].strip() == "nj"
assert menus["s"]["ɕ"].strip() == menus["c"]["ɕ"].strip() == "sj / C"
assert menus["s"]["ʂ"].strip() == "S" and menus["h"]["ʰ"].strip() == "^h"
for menu in menus.values():
    for symbol, hint in menu.items():
        assert " / " not in hint or symbol == "ɕ", (symbol, hint)
assert list(menus["ng"]) == ["ŋ", "ŋ̍"]
assert set(menus["e"]) == set("eɛəɤ") | {"ẽ"}
assert list(menus["?"]) == ["ʔ", "ʕ"]
assert list(menus["q"]) == ["q"]
assert not any(v in {"β", "ð", "ɬ"} for menu in menus.values() for v in menu)
print(f"{len(letters)} letter menus, {len(codes)} direct shortcuts and {len(retired)} retired aliases passed")

picks = [("nga35" + letter + "]" * i, "ŋa³⁵" + form)
         for letter in letters + "?" for i, form in enumerate(menus[letter])]
result = subprocess.run(sys.argv[1:], text=True, capture_output=True, check=True,
                        input="".join("bizic_ipa " + key + "\n" for key, _ in picks))
check_stderr(result.stderr)
for (key, expected), line in zip(picks, result.stdout.splitlines(), strict=True):
    assert line.rsplit("\t=", 1)[1] == expected, (key, expected, line)
print(f"{len(picks)} IPA selections with preceding text passed")
