#!/usr/bin/env python3
"""One-off hermetic ADB QA; run only on a disposable emulator."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import statistics
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[2]
BUILD = ROOT / "keyboard/build"
OUT = BUILD / "device-qa"
PKG = "biz.tujia.ime"
FIXTURE = PKG + ".e2e"
IME = PKG + "/.TujiaIme"
REMOTE = "/sdcard/Android/data/" + FIXTURE + "/files"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--suite", required=True)
parser.add_argument("--font", default="1.0")
args = parser.parse_args()
OUT.mkdir(parents=True, exist_ok=True)


def adb(*args, check=True, timeout=120):
    result = subprocess.run(["adb", *map(str, args)], capture_output=True, timeout=timeout)
    if check and result.returncode:
        raise RuntimeError(f"adb {args}: {result.stdout.decode(errors='replace')} {result.stderr.decode(errors='replace')}")
    return result.stdout.decode(errors="replace").strip()


def sh(*args, **kwargs):
    return adb("shell", *args, **kwargs)


def wait(predicate, description, timeout=30):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        result = predicate()
        if result:
            return result
        time.sleep(.25)
    raise RuntimeError("Timeout: " + description)


def setting(section, key):
    return sh("settings", "get", section, key)


def put(section, key, v):
    if v in ("null", ""):
        return sh("settings", "delete", section, key)
    return sh("settings", "put", section, key, v)


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(value + "\n")


def log(path, *args):
    try:
        save(path, adb(*args, check=False))
    except Exception as error:
        save(path, repr(error))


def verify_offline():
    # Android 9
    # needs the old airplane-mode broadcast; Android 11+ uses cmd.
    if api >= 30:
        sh("cmd", "connectivity", "airplane-mode", "enable")
        sh("cmd", "wifi", "set-wifi-enabled", "disabled")
    else:
        put("global", "airplane_mode_on", "1")
        sh("su", "0", "am", "broadcast", "-a", "android.intent.action.AIRPLANE_MODE", "--ez", "state", "true")
        sh("svc", "wifi", "disable")
        sh("svc", "data", "disable")
    wait(lambda: setting("global", "airplane_mode_on") == "1", "airplane mode confirmed")
    wait(lambda: setting("global", "wifi_on") == "0", "Wi-Fi disabled")
    pattern = re.compile(r"(?im)^\s*Active default network:\s*(?:none|null)\s*$")
    verified = wait(lambda: pattern.search(sh("dumpsys", "connectivity")), "no default network", 60)
    save(OUT / "offline-state.txt", verified.group(0).strip() + "\nWi-Fi=0, airplane=1")


def restore_network():
    if api >= 30:
        sh("cmd", "connectivity", "airplane-mode", "enable" if original["airplane_mode_on"] == "1" else "disable", check=False)
        sh("cmd", "wifi", "set-wifi-enabled", "enabled" if original["wifi_on"] == "1" else "disabled", check=False)
    else:
        put("global", "airplane_mode_on", original["airplane_mode_on"])
        sh("su", "0", "am", "broadcast", "-a", "android.intent.action.AIRPLANE_MODE", "--ez", "state", "true" if original["airplane_mode_on"] == "1" else "false", check=False)
        sh("svc", "wifi", "enable" if original["wifi_on"] == "1" else "disable", check=False)
    if api < 30 and original["mobile_data"] in ("0", "1"):
        sh("svc", "data", "enable" if original["mobile_data"] == "1" else "disable", check=False)


def install(apk):
    text = adb("install", str(apk), timeout=180)
    if "Success" not in text:
        raise RuntimeError(text)


def is_installed(package):
    return sh("pm", "path", package, check=False).startswith("package:")


def restore_ime():
    sh("ime", "set", original_ime, check=False)


def select():
    wait(lambda: IME in sh("ime", "list", "-a", "-s") or PKG + "/" + PKG + ".TujiaIme" in sh("ime", "list", "-a", "-s"), "Android registers installed IME")
    # PackageManager broadcasts following a clear can invalidate an immediate ime set.
    # Retry only preconditions. Never retry a measured input or an assertion here.
    for attempt in range(45):
        methods = sh("ime", "list", "-a", "-s")
        if original_ime in methods and (IME in methods or PKG + "/" + PKG + ".TujiaIme" in methods):
            sh("ime", "enable", IME, check=False)
            sh("ime", "set", IME, check=False)
            time.sleep(.5)
            if setting("secure", "default_input_method") in (IME, PKG + "/" + PKG + ".TujiaIme"):
                return
        time.sleep(1)
    raise RuntimeError("Unable to register and select the installed keyboard: " + methods)


def cold_reset(fresh, label):
    restore_ime()
    sh("am", "force-stop", FIXTURE)
    sh("am", "force-stop", PKG)
    if fresh:
        if "Success" not in sh("pm", "clear", PKG):
            raise RuntimeError("pm clear failed")
    no_pid = wait(lambda: not sh("pidof", PKG, check=False), "IME process is dead")
    save(OUT / label / "reset.txt", "pm clear (fresh app data)" if fresh else "force-stop (preserved app data)")
    select()


def instrument(suite, label, fresh=False, timeout=420):
    directory = OUT / label
    directory.mkdir(parents=True, exist_ok=True)
    sh("rm", "-rf", REMOTE, check=False)
    sh("mkdir", "-p", REMOTE, check=False)
    start = time.monotonic()
    with (directory / "instrumentation.log").open("w") as output:
        cmd = ["adb", "shell", "am", "instrument", "-w", "-r", "-e", "suite", suite,
               "-e", "captureFailure", "1", "-e", "freshInstall", "true" if fresh else "false",
               FIXTURE + "/.KeyboardTest"]
        try:
            result = subprocess.run(cmd, stdout=output, stderr=subprocess.STDOUT, timeout=timeout)
            code = result.returncode
        except subprocess.TimeoutExpired:
            output.write("\nHOST TIMEOUT\n")
            code = 124
    elapsed = time.monotonic() - start
    data = (directory / "instrumentation.log").read_text(errors="replace").replace("\r", "")
    print(f"{label}: {suite} in {elapsed:.1f}s", flush=True)
    for line in data.splitlines():
        if "step=" in line or "outcome=" in line or "failure=" in line:
            print(line, flush=True)
    # Pull everything the fixture captured, including arbitrary new PNG names
    # and raw memory reports; don't silently discard them with a whitelist.
    adb("pull", REMOTE + "/.", str(directory), check=False)
    log(directory / "processes.txt", "shell", "ps", "-A")
    log(directory / "meminfo-final.txt", "shell", "dumpsys", "meminfo", PKG)
    passed = code == 0 and "INSTRUMENTATION_RESULT: outcome=PASS" in data and "INSTRUMENTATION_CODE: -1" in data
    row = {"label": label, "suite": suite, "fresh_data": fresh, "seconds": round(elapsed, 2),
           "passed": passed, "candidate_wait_ms": [int(v) for v in re.findall(r"QA candidate wait milliseconds=(\d+)", data)]}
    save(directory / "case.json", json.dumps(row, indent=2))
    return row


def reader(apk, label, memory=False):
    d = OUT / label
    d.mkdir(parents=True, exist_ok=True)
    # Reader's Android accessibility, local DevTools and transport assertions
    # are the existing installed-app suite. Add only test-time evidence.
    script = ROOT / "keyboard/qa/learning-device.cjs"
    legacy = ROOT / "keyboard/qa/learning-legacy.cjs"
    reader_original = script.read_text()
    legacy_original = legacy.read_text()
    try:
        # This branch does not ship these temporary script changes.
        marker = "  await fs.writeFile(path.join(evidence, name + '.png'), png);"
        assert reader_original.count(marker) == 1
        addition = """
  if (process.env.QA_READER_MEMORY === '1') {
    await fs.writeFile(path.join(evidence, name + '-meminfo.txt'),
      await shell('dumpsys', 'meminfo', '--package', pkg));
    await fs.writeFile(path.join(evidence, name + '-processes.txt'),
      await shell('ps', '-A'));
  }
"""
        script.write_text(reader_original.replace(marker, marker + addition, 1))
        marker = "    await capture('grammar-north');"
        assert legacy_original.count(marker) == 1
        addition = """
    info.qaFontScale = Number(await shell('settings', 'get', 'system', 'font_scale'));
    info.qaViewport = await value('({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,bodyFont:getComputedStyle(document.body).fontSize})');
    passed('Android system font scale and reader viewport recorded');
    await visit('#history', 'history');
    await wait('!!document.querySelector("#history-lexicon .h-gloss-btn")', 'historical lexicon');
    info.qaHistory = await value(`(()=>{const shown=s=>Array.from(document.querySelectorAll(s)).some(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden');return {layout:document.documentElement.getAttribute('data-history-text-layout'),diagram:shown('.history-phon-chart'),tree:shown('.history-phylo svg'),viewport:innerWidth,rootScrollWidth:document.documentElement.scrollWidth,bodyScrollWidth:document.body.scrollWidth}})()`);
    await delay(550);
    await capture('history-overview-font-' + info.qaFontScale);
    info.qaHistory.tabs = [];
    for (const tab of ['rhyme','tone','init']) {
      await click('[data-h-phon="'+tab+'"]');
      const metric = await value(`(()=>{const c=document.querySelector('.history-phon-chart');return {visible:!!(c&&c.getClientRects().length),height:c?c.getBoundingClientRect().height:null}})()`);
      info.qaHistory.tabs.push({tab,...metric});
      await delay(400);
      await capture('history-' + tab + '-font-' + info.qaFontScale);
    }
    await click('#history-lexicon .h-gloss-btn');
    await wait('!!document.querySelector("dialog[open] .history-flow-wrap, dialog[open] .history-dtable")', 'historical comparison');
    info.qaHistory.detail = await value(`(()=>{const shown=s=>Array.from(document.querySelectorAll(s)).some(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden');return {flow:shown('dialog[open] .history-flow-wrap'),table:shown('dialog[open] .history-dtable')}})()`);
    assert.equal(await value('!!document.querySelector("dialog[open] [data-h-dmode=flow]")'),info.qaFontScale < 1.399);
    assert.equal(await value('!!document.querySelector("dialog[open] [data-h-copy-table]")'),info.qaFontScale >= 1.399);
    await value('document.querySelector("dialog[open] .history-flow-wrap, dialog[open] .history-dtable").scrollIntoView()');
    await delay(650);
    await capture('history-detail-default-font-' + info.qaFontScale);
    if(await value('!!document.querySelector("dialog[open] [data-h-dmode=table]")')) {
      await click('dialog[open] [data-h-dmode=table]');
      await wait('!!document.querySelector("dialog[open] .history-dtable")', 'historical comparison table');
      await capture('history-detail-table-font-' + info.qaFontScale);
    }
    await shell('input','keyevent','KEYCODE_BACK');
    await wait('!document.querySelector("#detail[open]")', 'back from history comparison');
    console.log('Android history layout',JSON.stringify(info.qaHistory));
    const large = info.qaFontScale >= 1.399;
    assert.equal(info.qaHistory.detail.table, large, 'Comparison table visibility');
    assert.equal(info.qaHistory.detail.flow, !large, 'Default comparison view');
    assert.equal(info.qaHistory.rootScrollWidth, info.qaHistory.viewport, 'No page-wide overflow');
    passed('History detail follows Android font scale');
    await visit('#grammar/north/101/1', 'grammar');
"""
        legacy.write_text(legacy_original.replace(marker, marker + addition, 1))
        # Repeat reader cold process cycles (acknowledgment persists); no
        # additional APK reinstall or clearing. Each cycle has a screenshot.
        if memory:
            marker = "    info.checks.push('Acknowledgement survives a cold process restart');"
            assert script.read_text().count(marker) == 1
            addition = """
    await capture('reader-restart-0');
    for (let i=1;i<=3;i++) {
      await shell('am','force-stop',pkg);
      await shell('am','start','-W','-n',pkg+'/.LearningActivity');
      await waitFor(()=>readerSocket(info.api),'reader process restart '+i);
      assert(await activeActivity('LearningActivity'));
      await capture('reader-restart-'+i);
    }
"""
            script.write_text(script.read_text().replace(marker, marker + addition, 1))
        env = dict(os.environ, TUJIA_QA_RAW_CDP="1", QA_READER_MEMORY="1" if memory else "0")
        cmd = ["node", str(script), adb("get-serialno"), str(apk),
               str(ROOT / "scripts/test-offline-mobile.cjs"), str(d)]
        with (d / "reader.log").open("w") as f:
            result = subprocess.run(cmd, cwd=ROOT, stdout=f, stderr=subprocess.STDOUT, env=env, timeout=780)
        print((d / "reader.log").read_text(errors="replace"), flush=True)
        return {"label": label, "suite": "reader", "passed": result.returncode == 0}
    finally:
        script.write_text(reader_original)
        legacy.write_text(legacy_original)


def uninstall(package):
    if is_installed(package):
        adb("uninstall", package, check=False)


def sample_summary(directory, pattern="*memory-*.txt"):
    rows = []
    for file in sorted(directory.rglob(pattern)):
        data = file.read_text(errors="replace")
        # Android 15 App Summary format; older table fallback for completeness.
        pss = re.findall(r"(?m)^\s*TOTAL PSS:\s*(\d+)", data)
        rss = re.findall(r"TOTAL RSS:\s*(\d+)", data)
        if not pss:
            pss = re.findall(r"(?m)^\s*TOTAL\s+(\d+)\s+", data)
        if pss:
            rows.append({"state": file.stem.removeprefix("qa-memory-"), "pss_kib": sum(map(int, pss)),
                         "rss_kib": sum(map(int, rss)) if rss else None, "report": str(file.relative_to(OUT))})
    return rows


def med(rows, prefix):
    values = [r["pss_kib"] for r in rows if r["state"].startswith(prefix)]
    return statistics.median(values) if values else None


if "1" not in (sh("getprop", "ro.kernel.qemu"), sh("getprop", "ro.boot.qemu")):
    raise SystemExit("Refusing to alter a real/personal device. Use disposable emulator.")
if is_installed(PKG) or is_installed(FIXTURE):
    raise SystemExit("Refusing to erase already installed app; expect a clean emulator.")
api = int(sh("getprop", "ro.build.version.sdk"))
wait(lambda: "/" in setting("secure", "default_input_method"), "default IME registered", 60)
original_ime = setting("secure", "default_input_method")
if not original_ime or original_ime == "null":
    raise RuntimeError("A default IME is required for cleanup")
settings = {"global": ["window_animation_scale", "transition_animation_scale", "animator_duration_scale",
                       "airplane_mode_on", "wifi_on", "mobile_data"],
            "system": ["font_scale", "accelerometer_rotation", "user_rotation"],
            "secure": ["show_ime_with_hard_keyboard"]}
original = {key: setting(section, key) for section, keys in settings.items() for key in keys}
old_wm = {key: sh("wm", key) for key in ("size", "density")}
save(OUT / "device.txt", "\n".join([
    "serial=" + adb("get-serialno"), "fingerprint=" + sh("getprop", "ro.build.fingerprint"),
    "api=" + str(api), "suite=" + args.suite, "font=" + args.font,
    *old_wm.values(), (BUILD / "commits.txt").read_text(), (BUILD / "checksums.txt").read_text(),
    json.dumps(original, ensure_ascii=False, indent=2)]))
rows = []
fatal = None
memory_summary = {}
try:
    # Poll all animation settings before touching the installed app.
    for key in ("window_animation_scale", "transition_animation_scale", "animator_duration_scale"):
        put("global", key, "0")
        assert float(setting("global", key)) == 0
    put("system", "font_scale", args.font)
    wait(lambda: abs(float(setting("system", "font_scale")) - float(args.font)) < .01, "font scale")
    if float(args.font) != 1.0:
        sh("am", "force-stop", "com.google.android.apps.nexuslauncher", check=False)
    put("system", "accelerometer_rotation", "0")
    put("system", "user_rotation", "0")
    put("secure", "show_ime_with_hard_keyboard", "1")
    sh("input", "keyevent", "KEYCODE_WAKEUP")
    sh("wm", "dismiss-keyguard", check=False)
    adb("logcat", "-c", check=False)
    verify_offline()
    # Let the disposable system finish its first-boot setup before the install.
    wait(lambda: sh("getprop", "sys.boot_completed") == "1", "system boot", 90)
    sh("am", "start", "-W", "-a", "android.settings.SETTINGS", check=False)
    time.sleep(3)
    candidate = BUILD / ("typing.apk" if args.suite == "typing-only" else "qa-keyboard.apk")
    if args.suite == "reader":
        rows.append(reader(candidate, "candidate"))
    elif args.suite in ('compact', 'suffixes'):
        install(BUILD / "fixture.apk")
        order = []
        for apk, label in [(BUILD / 'original.apk', 'previous'),(candidate, 'current')]:
            install(apk)
            cold_reset(True,label)
            result=instrument(args.suite,label,fresh=True,timeout=500)
            rows.append(result)
            if not result["passed"]: raise AssertionError("Cannot compare " + label)
            lines=(OUT / label / 'instrumentation.log').read_text().splitlines()
            ranking=[l.split("step=COMPARE ",1)[1] for l in lines if any("step=" + k in l for k in ("Letter keys Q=", "Handwriting panel ", "First input after IME startup", "IPA handwriting 过:"))]
            save(OUT/(label+'.txt'),"\n".join(ranking))
            print(label,ranking[:4],ranking[-1])
            order.append(ranking)
            restore_ime()
            uninstall(PKG)
        if not order[0] or order[0] != order[1]:
            raise AssertionError("Activity evidence changed")
    elif args.suite == "qa-edge-supplement":
        install(candidate)
        install(BUILD / "fixture.apk")
        # Each fixture runs independently, so a failure in an early assertion
        # does not skip the remaining user-facing edge cases.
        for suite in ("qa-delayed", "qa-hidden", "qa-no-id", "qa-private"):
            label = suite
            cold_reset(True, label)
            rows.append(instrument(suite, label, fresh=True, timeout=240))
    elif args.suite in ("cold-stress", "restart-stress"):
        install(candidate)
        install(BUILD / "fixture.apk")
        # Both fresh data and genuine death with data preserved. Alternate
        # normal first draft and same-editor restart; no retries hiding losses.
        iterations = (16 if args.suite=="restart-stress" else 12) if api == 35 else 8
        for index in range(iterations):
            fresh = index % 4 in (0, 1)
            label = f"iteration-{index+1:02d}-" + ("fresh" if fresh else "process")
            cold_reset(fresh, label)
            rows.append(instrument("qa-cold-restart" if (index % 2 or args.suite=="restart-stress") else "qa-cold", label, fresh=fresh, timeout=155))
    else:
        install(candidate)
        install(BUILD / "fixture.apk")
        cold_reset(True, "candidate")
        rows.append(instrument(args.suite, "candidate", fresh=True, timeout=680))
except Exception as error:
    fatal = repr(error)
    print(f"QA infrastructure failure: {fatal}", file=sys.stderr, flush=True)
finally:
    log(OUT / "logcat.txt", "logcat", "-d", "-v", "threadtime")
    log(OUT / "crash.log", "logcat", "-d", "-b", "crash")
    crash = (OUT / "crash.log").read_text()
    if "Process: biz.tujia.ime" in crash or ">>> biz.tujia.ime" in crash:
        fatal = fatal or "Crash in application process"
    log(OUT / "final-connectivity.txt", "shell", "dumpsys", "connectivity")
    restore_ime()
    uninstall(FIXTURE)
    uninstall(PKG)
    restore_network()
    for section, keys in settings.items():
        for key in keys:
            if key not in ("airplane_mode_on", "wifi_on", "mobile_data"):
                put(section, key, original[key])
    for key in ("density", "size"):
        override = re.search(r"Override (?:density|size):\s*(\S+)", old_wm[key], re.I)
        sh("wm", key, override.group(1) if override else "reset", check=False)
    save(OUT / "results.json", json.dumps({"suite": args.suite, "api": api, "font": args.font,
        "cases": rows, "memory": memory_summary, "infrastructure_error": fatal}, ensure_ascii=False, indent=2))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as f:
            f.write(f"### Android API {api}, {args.suite}, system font {args.font}\n\n")
            for row in rows:
                f.write(f"- {'PASS' if row['passed'] else 'FAIL'}: {row['label']} / {row['suite']}\n")
            if fatal:
                f.write(f"- Infrastructure/measurement error: {fatal}\n")
            if memory_summary:
                f.write("\n```json\n" + json.dumps(memory_summary, indent=2) + "\n```\n")
# Baseline failures remain reported evidence; a candidate failure is fatal.
sys.exit(1 if fatal or not rows or not all(r["passed"] for r in rows if not r["label"].startswith("baseline")) else 0)
