#!/usr/bin/env bash
# Cold-start and memory measurement for the Android app on a connected device or emulator (docs/PERFORMANS.md, K-153).
#
#   ./scripts/measure-startup.sh                 # debug build, 10 cold starts
#   ./scripts/measure-startup.sh -p app.kestelim -n 20 -s <serial>
#
# Needs only adb. Installs nothing: build and install the APK first (./gradlew :androidApp:installDebug, or
# installStaging for numbers closer to release: not debuggable, same code). Debug builds are slower; never compare
# a debug number with a release target.
set -euo pipefail

PACKAGE="app.kestelim.debug"
RUNS=10
SERIAL=""
ACTIVITY="app.kestelim.MainActivity"

while getopts "p:n:s:h" opt; do
  case "$opt" in
    p) PACKAGE="$OPTARG" ;;
    n) RUNS="$OPTARG" ;;
    s) SERIAL="$OPTARG" ;;
    h | *) sed -n '2,9p' "$0"; exit 0 ;;
  esac
done

ADB=(adb)
[[ -n "$SERIAL" ]] && ADB+=(-s "$SERIAL")

command -v adb >/dev/null || { echo "adb not found (Android SDK platform-tools)" >&2; exit 1; }
"${ADB[@]}" get-state >/dev/null 2>&1 || { echo "no device: connect one or start an emulator" >&2; exit 1; }
"${ADB[@]}" shell pm path "$PACKAGE" >/dev/null 2>&1 || { echo "$PACKAGE is not installed" >&2; exit 1; }

model=$("${ADB[@]}" shell getprop ro.product.model | tr -d '\r')
sdk=$("${ADB[@]}" shell getprop ro.build.version.sdk | tr -d '\r')
ram_kb=$("${ADB[@]}" shell cat /proc/meminfo | awk '/MemTotal/ {print $2}')
version=$("${ADB[@]}" shell dumpsys package "$PACKAGE" | awk -F= '/versionName/ {print $2; exit}' | tr -d '\r')
echo "Device: $model, API $sdk, RAM $((ram_kb / 1024)) MB · $PACKAGE $version · $RUNS cold starts"

times=()
for i in $(seq 1 "$RUNS"); do
  # Cold start: process killed. The first run after install also compiles (no baseline profile yet), so it is
  # reported but left out of the median.
  "${ADB[@]}" shell am force-stop "$PACKAGE"
  sleep 1
  out=$("${ADB[@]}" shell am start -W -n "$PACKAGE/$ACTIVITY" | tr -d '\r')
  t=$(awk -F': ' '/TotalTime/ {print $2}' <<<"$out")
  [[ -z "$t" ]] && { echo "run $i: no TotalTime in output:"; echo "$out"; exit 1; }
  echo "run $i: ${t} ms"
  [[ "$i" -gt 1 ]] && times+=("$t")
  sleep 2
done

if [[ ${#times[@]} -gt 0 ]]; then
  sorted=$(printf '%s\n' "${times[@]}" | sort -n)
  n=${#times[@]}
  median=$(sed -n "$(((n + 1) / 2))p" <<<"$sorted")
  min=$(head -1 <<<"$sorted")
  max=$(tail -1 <<<"$sorted")
  echo "Cold start (TotalTime, runs 2..$RUNS): median ${median} ms, min ${min} ms, max ${max} ms"
fi

# Memory after the home screen has settled (images, first API answers).
sleep 5
pss=$("${ADB[@]}" shell dumpsys meminfo "$PACKAGE" | awk '/TOTAL PSS:/ {print $3; exit} /TOTAL:/ {print $2; exit}')
echo "Memory (total PSS ~5 s after start): $((pss / 1024)) MB"

apk=$("${ADB[@]}" shell pm path "$PACKAGE" | head -1 | sed 's/package://' | tr -d '\r')
size=$("${ADB[@]}" shell stat -c %s "$apk" | tr -d '\r')
echo "Installed base APK: $((size / 1024 / 1024)) MB"
