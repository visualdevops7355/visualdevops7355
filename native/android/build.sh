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
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$jar" -d "$dir/classes" native/android/MainActivity.java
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
unset TEST_PASS
"$tools/apksigner" verify --verbose --print-certs "$result"
"$tools/aapt" dump badging "$result" | grep -E '^package:|^sdkVersion|^targetSdkVersion|^uses-permission:|^launchable-activity:'
sha256sum "$result"
