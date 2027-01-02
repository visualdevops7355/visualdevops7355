#!/usr/bin/env bash
# Run at project root with Node 24, JDK 17 and the stock Android SDK.
set -euo pipefail
tools="$ANDROID_HOME/build-tools/35.0.0"
jar="$ANDROID_HOME/platforms/android-35/android.jar"
dir=build/android
result=out/Velora-0.24.0-Android.apk
mkdir -p "$dir/classes" "$dir/dex" out
node native/prepare.mjs android
"$tools/aapt2" compile --dir native/android/res -o "$dir/res.zip"
"$tools/aapt2" link -I "$jar" --manifest native/android/AndroidManifest.xml \
  -A "$dir/ui" -o "$dir/base.apk" "$dir/res.zip"
javac -encoding UTF-8 --release 8 -classpath "$jar" -d "$dir/classes" native/android/MainActivity.java
jar cf "$dir/classes.jar" -C "$dir/classes" .
"$tools/d8" --release --min-api 29 --lib "$jar" --output "$dir/dex" "$dir/classes.jar"
zip -q -j "$dir/base.apk" "$dir/dex/classes.dex"
"$tools/zipalign" -f 4 "$dir/base.apk" "$dir/aligned.apk"
tmp=$(mktemp -d)
trap 'rm -f "$tmp/test.p12"; rmdir "$tmp"' EXIT
export TEST_PASS=$(openssl rand -hex 24)
keytool -genkeypair -noprompt -keystore "$tmp/test.p12" -storetype PKCS12 \
  -storepass:env TEST_PASS -keypass:env TEST_PASS -alias preview -keyalg RSA \
  -keysize 3072 -validity 365 -dname 'CN=Velora Android Preview Test Only'
"$tools/apksigner" sign --ks "$tmp/test.p12" --ks-pass env:TEST_PASS --out "$result" "$dir/aligned.apk"
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
  testdir="$dir/test"
  mkdir -p "$testdir/classes" "$testdir/dex"
  "$tools/aapt2" link -I "$jar" --manifest native/android/test/AndroidManifest.xml -o "$testdir/base.apk"
  javac -encoding UTF-8 --release 8 -classpath "$jar" -d "$testdir/classes" native/android/test/Smoke.java
  jar cf "$testdir/test.jar" -C "$testdir/classes" .
  "$tools/d8" --release --min-api 29 --lib "$jar" --output "$testdir/dex" "$testdir/test.jar"
  zip -q -j "$testdir/base.apk" "$testdir/dex/classes.dex"
  "$tools/zipalign" -f 4 "$testdir/base.apk" "$testdir/aligned.apk"
  "$tools/apksigner" sign --ks "$tmp/test.p12" --ks-pass env:TEST_PASS --out "$testdir/instrumentation.apk" "$testdir/aligned.apk"
fi
unset TEST_PASS
"$tools/apksigner" verify --verbose --print-certs "$result"
"$tools/aapt" dump badging "$result" | grep -E '^package:|^sdkVersion|^targetSdkVersion|^uses-permission:|^launchable-activity:'
sha256sum "$result"
