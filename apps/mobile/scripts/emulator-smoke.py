#!/usr/bin/env python3
"""Walks through the installed Android app on an emulator or phone and takes pictures (K-195). Needs only adb.

  python3 scripts/emulator-smoke.py <package> <output folder>

Reads the live site through the app like one person would; fails if a screen does not open or the app crashes.
"""
import pathlib
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

package, out = sys.argv[1], pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)


def adb(*args, check=True):
    return subprocess.run(["adb", *args], check=check, capture_output=True, timeout=60).stdout


def shot(name):
    (out / f"{name}.png").write_bytes(adb("exec-out", "screencap", "-p"))


def nodes():
    """(label, bounds) of everything the accessibility services see."""
    adb("shell", "rm", "-f", "/sdcard/ui.xml")
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml", check=False)
    try:
        tree = ET.fromstring(adb("exec-out", "cat", "/sdcard/ui.xml"))
    except ET.ParseError:
        return []
    return [
        (label, tuple(map(int, re.findall(r"-?\d+", n.get("bounds")))))
        for n in tree.iter("node")
        for label in {n.get("text"), n.get("content-desc")} - {"", None}
    ]


def find(pattern, last=False, timeout=60):
    end = time.time() + timeout
    seen = []
    while time.time() < end:
        seen = nodes()
        if not adb("shell", "pidof", package, check=False).strip():
            break  # crashed: no need to wait
        hits = [b for label, b in seen if re.fullmatch(pattern, label, re.S)]
        if hits:
            return hits[-1 if last else 0]
        time.sleep(1)
    shot("failed")
    print(adb("logcat", "-d", "-b", "crash").decode(errors="replace"))
    sys.exit(f"not on screen: {pattern}\nseen: {[label for label, _ in seen]}")


def tap(pattern, last=False):
    x0, y0, x1, y1 = find(pattern, last)
    adb("shell", "input", "tap", str((x0 + x1) // 2), str((y0 + y1) // 2))
    time.sleep(1.5)


def back():
    adb("shell", "input", "keyevent", "BACK")
    time.sleep(1.5)


width, height = map(int, re.findall(r"(\d+)x(\d+)", adb("shell", "wm", "size").decode())[-1])


def swipe(x0, y0, x1, y1):
    points = [str(int(v)) for v in (x0 * width, y0 * height, x1 * width, y1 * height)]
    adb("shell", "input", "swipe", *points, "300")
    time.sleep(1.5)


adb("logcat", "-c", check=False)
print(adb("shell", "am", "start", "-W", "-n", f"{package}/app.kestelim.MainActivity").decode())
find("Atla")
time.sleep(2)
shot("00-tanitim")
tap("İleri")
tap("Atla")
find("Hızlı İşlemler")
time.sleep(4)  # pictures
shot("01-ana-sayfa")
swipe(0.5, 0.8, 0.5, 0.3)
shot("02-ana-sayfa-alt")
for link, name in (("pharmacy", "23-nobetci-eczane"),):
    adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", f"kestelim://{link}", package)
    find(r"Yol tarifi|e-Devlet listesini aç")  # with or without a pharmacy to show
    shot(name)
    back()

tap("Hizmetler", last=True)
time.sleep(2)
shot("03-hizmetler")
tap(r"Randevu ve\s+Rezervasyon")
tap(r"(?s)Salon Rezervasyon.*")
find("Sonraki ay")
time.sleep(1)
shot("13-salon-takvimi")
back()
back()
tap("Belediyemiz", last=True)
time.sleep(2)
shot("04-belediyemiz")
tap("Özgeçmişi ve fotoğrafları")
find(r"(?s).*Başkan’ın Özgeçmişi.*")
time.sleep(4)
shot("14-baskan")
back()
tap("İletişim", last=True)
time.sleep(2)
shot("05-iletisim")

tap("Keşfet", last=True)
time.sleep(2)
shot("05-kesfet")
tap("Bildir", last=True)
find(r"Ne yapmak istiyorsunuz\?")
shot("05-bildir")
back()
adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", "kestelim://page/haberler", package)
find(r".*\d{2}[./]\d{2}[./]\d{4}.*|.*\b20\d{2}\b.*")
time.sleep(4)
shot("06-haberler")
adb("shell", "input", "tap", str(width // 2), str(height // 2))
find(r"Görsel 1 / \d+")
time.sleep(4)
shot("07-haber")
# Reads aloud, or says that the phone has no Turkish voice; either way the app goes on.
tap("Sesli dinle")
time.sleep(3)
shot("17-sesli-dinle")
if any(label == "Durdur" for label, _ in nodes()):
    tap("Durdur")
tap("Yazı boyutu")
tap("Yazı boyutu")
shot("20-buyuk-yazi")
tap("Yazı boyutu")
tap(r"Görsel 1 / \d+")
find("Görseli kapat")
time.sleep(4)
shot("08-gorsel")
if any(re.fullmatch(r"1 / \d+", label) for label, _ in nodes()):
    swipe(0.85, 0.5, 0.15, 0.5)
    find(r"2 / \d+")
    shot("09-gorsel-kaydirildi")
tap("Yakınlaştır")
find("Uzaklaştır")
shot("10-gorsel-buyuk")
tap("Uzaklaştır")
find("Yakınlaştır")
back()
# Keep the news item, then find it under "Kaydettiklerim".
for _ in range(25):
    if any(label == "Kaydet" for label, _ in nodes()):
        break
    swipe(0.5, 0.75, 0.5, 0.35)
tap("Kaydet")
find("Kaydedildi")
back()
tap("Menüyü aç")
# Alerts: the phone asks for the permission, then the first look at the site runs in the background at once (K-203).
tap("Bildirimler.*")
if any(label == "Allow" for label, _ in nodes()):
    shot("18-bildirim-izni")
    tap("Allow")
time.sleep(1)
shot("19-bildirimler-acik")
end = time.time() + 60
looked = b""
while not looked and time.time() < end:
    time.sleep(2)
    looked = b"\n".join(l for l in adb("logcat", "-d", "-s", "WM-WorkerWrapper:I").splitlines() if b"NewsAlertWorker" in l)
if b"Worker result SUCCESS" not in looked:
    sys.exit("the background look at the news did not succeed: " + looked.decode(errors="replace"))
tap("Kaydettiklerim")
find(r".*\b20\d{2}\b.*")
shot("15-kaydettiklerim")
back()
find("Hizmetler")

# What a long press on the app's icon opens.
adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", "kestelim://emergency", package)
find("Telefon Rehberi")
time.sleep(4)
shot("16-kisayol")
back()
find("Hizmetler")
# The municipality's other sites (K-207).
for link, label, name in (("library", "Kitap Ara", "21-kutuphane"), ("events", "Etkinlikler", "22-etkinlikler")):
    adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", f"kestelim://{link}", package)
    find(label)
    time.sleep(6)
    shot(name)
    back()
    find("Hizmetler")

# Rotation and return from the background must keep the app alive.
adb("shell", "settings", "put", "system", "accelerometer_rotation", "0")
adb("shell", "settings", "put", "system", "user_rotation", "1")
time.sleep(4)
shot("11-yatay")
adb("shell", "settings", "put", "system", "user_rotation", "0")
time.sleep(2)
adb("shell", "input", "keyevent", "HOME")
time.sleep(3)
shot("12-ana-ekran")
adb("shell", "am", "start", "-n", f"{package}/app.kestelim.MainActivity")
find("Hizmetler")

# Thousands of random touches (K-209): the app must neither close nor stand still. Without internet, so that nothing
# reaches the municipality; Android's own "monkey" stays inside this app.
adb("shell", "svc", "wifi", "disable")
adb("shell", "svc", "data", "disable")
# The touches must not be able to pull down the quick settings and switch it on again.
adb("shell", "cmd", "statusbar", "disable-for-setup", "true")
time.sleep(5)
if b"1 received" in adb("shell", "ping", "-c", "1", "-W", "3", "8.8.8.8", check=False):
    sys.exit("the emulator is still online; no random touches")
for seed in ("7", "21", "42"):
    r = subprocess.run(
        ["adb", "shell", "monkey", "-p", package, "-s", seed, "--throttle", "40", "--pct-syskeys", "0", "--pct-appswitch", "5", "2000"],
        capture_output=True, text=True, timeout=400)
    print(f"monkey {seed}:", r.stdout.strip().splitlines()[-1:])
    if "Events injected: 2000" not in r.stdout or "CRASH" in r.stdout or "NOT RESPONDING" in r.stdout:
        shot(f"failed-monkey-{seed}")
        # Who crashed or stood still, and where its threads were, comes first; the end is only memory figures (K-243).
        (out / f"failed-monkey-{seed}.txt").write_text(r.stdout + r.stderr, encoding="utf-8")
        (out / f"failed-monkey-{seed}-log.txt").write_bytes(adb("logcat", "-d", "-t", "4000"))
        told = [i for i, l in enumerate(r.stdout.splitlines()) if "CRASH" in l or "NOT RESPONDING" in l]
        start = told[0] if told else 0
        sys.exit("\n".join(r.stdout.splitlines()[start:start + 80]) + "\n" + r.stdout[-1500:] + r.stderr[-2000:])
shot("23-rastgele-dokunus")
# How the frames were drawn since the app started; a number to compare runs with, the emulator has no graphics card.
print("\n".join(l for l in adb("shell", "dumpsys", "gfxinfo", package).decode(errors="replace").splitlines() if re.search(r"Total frames|Janky frames|percentile", l)))
# The network stays off: whatever the touches typed goes nowhere.
adb("shell", "am", "force-stop", package)

crashes = adb("logcat", "-d", "-b", "crash").decode(errors="replace")
if package in crashes:
    sys.exit(crashes)
print("ok")
