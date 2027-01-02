# Velora 0.24 preview

The native editions share Velora's start page and tab model. This preview adds native page views to the published 0.23 interface. It is a new build of the project. Its installers and signing keys are independent of earlier builds.

[Download the test builds](https://github.com/visualdevops7355/visualdevops7355/releases/tag/velora-v0.24.0-preview) · [Try the web demo](https://velora-visualdevops7355.insightfulcherry128.chatgpt.site/?v=23) · [Testing checklist](TESTING.md)

## Choose a build

| Platform | How to try it | Scope |
| --- | --- | --- |
| Web | [Launch the demo](https://velora-visualdevops7355.insightfulcherry128.chatgpt.site/?v=23) or open the bundled HTML in Chrome | External websites open in regular browser tabs. No install required. |
| Windows x64 | [Installer](https://github.com/visualdevops7355/visualdevops7355/releases/download/velora-v0.24.0-preview/Velora-0.24.0-Setup-x64.exe) | A per-user installation using Electron 45.8.3. Tabs load HTTPS pages inside Velora. |
| Android 10+ | [APK](https://github.com/visualdevops7355/visualdevops7355/releases/download/velora-v0.24.0-preview/Velora-0.24.0-Android.apk) | The Java app uses Android System WebView. A current WebView is recommended. The package ID ends in `.velora.preview`. |

Use sample data on a test device. Both packages use temporary test certificates. No trusted publisher identity or automatic updates are provided. Respect operating system warnings and use the web demo when unsure. Android may require a clean installation across test builds due to different signing keys. Back up any bookmarks first.

## Verify a download

Compare the SHA-256 value with [the checksum file](https://github.com/visualdevops7355/visualdevops7355/releases/download/velora-v0.24.0-preview/SHA256SUMS.txt) from the same release or use the [copy in this repository](../checksums/0.24.0.txt). This checks whether you have the file that was published. The test certificate does not establish the identity of the publisher.

```powershell
Get-FileHash .\Velora-0.24.0-Setup-x64.exe -Algorithm SHA256
Get-FileHash .\Velora-0.24.0-Android.apk -Algorithm SHA256
```

## How the shell works

1. [The preparation script](../native/prepare.mjs) checks the web assets, copies them into the platform build directory and connects the local interface to its native host. It leaves the web demo unchanged.
2. [The host adapter](../native/host.js) sends an active tab identifier, URLs, viewport dimensions and menu visibility to the platform. [The tab model](../native/navigation.js) processes top-level navigation events, including changes initiated by a site.
3. [The Electron main process](../native/windows/main.cjs) creates sandboxed website views below the toolbar. Only the local interface receives the preload API. [The Android activity](../native/android/MainActivity.java) serves bundled assets on a local HTTPS origin and sends a message port to that origin. External pages use their own WebViews.
4. Each platform keeps a limited number of live pages. Older tabs may reload when selected. Unsaved page forms can be lost.

## Build on Windows

Use a fresh checkout, Node.js 24, PowerShell 7, NSIS 3 and Windows x64. The build downloads the pinned Electron runtime and checks its SHA-256 value. The script uses Chocolatey if NSIS is missing. Run from the project root.

```powershell
./native/windows/build.ps1
```

The installer appears in `out/`. Its test key is created in the current user's certificate store and removed after signing. No certificate is added to a trusted root store. The [Windows workflow](../.github/workflows/windows.yml) tests install and removal on a fresh runner.

## Build on Linux for Android

Use Node.js 24, JDK 17, Android command-line tools, OpenSSL and ZIP. Set `ANDROID_HOME` to an Android SDK with the following packages.

```sh
sdkmanager 'platforms;android-35' 'build-tools;35.0.0'
bash native/android/build.sh
```

The script creates an APK in `out/`, signs it with an ephemeral key, verifies it with `apksigner` and removes the temporary key. The [Android workflow](../.github/workflows/android.yml) includes emulator checks. The emulator script is for disposable CI runners.

## Known limits

- Local profiles organize saved data. Other users of the same device can switch profiles. Android shares website cookies across profiles. On Windows, website sessions are temporary and can end when switching profiles.
- Website permissions are limited. Android hands off downloads to a system browser with confirmation. Camera results depend on the camera app and may be reduced in resolution.
- The no-history option skips selected Velora records. It does not prevent website cookies, downloads or operating system records.
- The public web demo, Windows and Android store settings separately. The app has no Velora login, cloud sync or AI Research service.
- Use this preview for evaluation. Camera hardware, touch accessibility, site compatibility and long-running sessions need further testing.
