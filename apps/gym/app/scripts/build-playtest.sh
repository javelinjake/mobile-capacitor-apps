#!/usr/bin/env bash
# Build the local, offline Gym Android playtest. Run from a normal developer terminal.
set -euo pipefail
app_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
root="$(cd "$app_dir/../../.." && pwd)"
cd "$root"
if ! grep -Eq 'applicationId "[^"]+\.dev"' "$app_dir/android/app/build.gradle"; then
  echo "Expected the development Android application ID. Run native:configure with APP_ENV=dev first." >&2
  exit 1
fi
APP_ENV=dev pnpm --filter @ld/app-gym build:native
APP_ENV=dev pnpm --filter @ld/app-gym exec cap sync android
(
  cd "$app_dir/android"
  export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
  export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
  ./gradlew assembleDebug
)
mkdir -p "$root/playtest"
apk="$root/playtest/gym-playtest.apk"
cp "$app_dir/android/app/build/outputs/apk/debug/app-debug.apk" "$apk"
shopt -s nullglob
drives=("$HOME"/Library/CloudStorage/GoogleDrive-*/"My Drive")
if [ "${#drives[@]}" -eq 1 ] && [ -d "${drives[0]}" ]; then
  mkdir -p "${drives[0]}/Playtest APKs"
  cp "$apk" "${drives[0]}/Playtest APKs/"
  echo "Copied to Google Drive's Playtest APKs folder."
else
  echo "Google Drive folder not uniquely available; skipping Drive copy."
fi
echo "APK: $apk"
echo "Built from $(git branch --show-current) at $(git rev-parse --short HEAD) plus current working tree."
