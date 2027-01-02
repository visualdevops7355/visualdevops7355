#!/usr/bin/env bash
set -euo pipefail
test "$GITHUB_ACTIONS" = true
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
export ANDROID_USER_HOME="$HOME/.android"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
mkdir -p "$ANDROID_AVD_HOME"
image='system-images;android-35;google_apis;x86_64'
sdkmanager emulator "$image" > build/android/sdk.log
echo no | avdmanager create avd -n VeloraQA -k "$image" -p "$ANDROID_AVD_HOME/VeloraQA.avd" -d pixel_6 --force
test -s "$ANDROID_AVD_HOME/VeloraQA.avd/config.ini"
printf 'avd.ini.encoding=UTF-8\npath=%s\ntarget=android-35\n' "$ANDROID_AVD_HOME/VeloraQA.avd" > "$ANDROID_AVD_HOME/VeloraQA.ini"
emulator -list-avds
if ! test -w /dev/kvm; then
  if ! command -v setfacl >/dev/null; then sudo apt-get install -y acl; fi
  sudo setfacl -m "u:$(id -un):rw" /dev/kvm
fi
emulator -avd VeloraQA -no-window -no-snapshot -no-audio -no-boot-anim -gpu swiftshader -cores 2 -memory 3072 >build/android/emulator.log 2>&1 &
pid=$!
trap 'adb emu kill >/dev/null 2>&1 || true' EXIT
for i in $(seq 1 115); do
  if ! kill -0 "$pid" 2>/dev/null; then tail -40 build/android/emulator.log; exit 1; fi
  if adb shell getprop sys.boot_completed 2>/dev/null | grep -q 1; then break; fi
  sleep 3
done
adb shell getprop sys.boot_completed | grep -q 1
adb shell input keyevent 82
adb shell settings put secure show_ime_with_hard_keyboard 0
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb install out/Velora-0.24.0-Android.apk
adb shell dumpsys webviewupdate | head -15
adb logcat -c
adb install -t build/android/test/instrumentation.apk
run_case(){
  adb shell am instrument -w -e phase "$1" io.github.visualdevops7355.velora.test/.Smoke | tee "build/android/$1.log"
  if ! grep -q "velora=$2" "build/android/$1.log"; then
    adb logcat -d -t 4000 | grep -E 'chromium|AndroidRuntime|FATAL EXCEPTION|MainActivity|velora.preview|crash_dump|WebView|Render process' | tail -45 || true
    exit 1
  fi
}
run_case navigation NAVIGATION_OK
adb shell am force-stop io.github.visualdevops7355.velora.preview
run_case restart RESTART_OK
echo 'PASS Android emulator launch, menu, HTTPS browsing, Back and cold restart'
adb uninstall io.github.visualdevops7355.velora.test
adb uninstall io.github.visualdevops7355.velora.preview
