#!/usr/bin/env bash
# Draws the website-derived screens to PNG files without an emulator (Compose on the JVM, Skia).
# Output: apps/mobile/docs/ekran-goruntuleri/*.png + INDEX.md (screen -> kestel.bel.tr page).
set -euo pipefail
cd "$(dirname "$0")/.."
KESTELIM_SCREENSHOTS=1 ./gradlew :composeApp:cleanJvmTest :composeApp:jvmTest --tests 'app.kestelim.screens.ScreenshotsTest'
ls -1 docs/ekran-goruntuleri
