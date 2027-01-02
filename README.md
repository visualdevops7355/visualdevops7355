# Velora Browser

A browser for Windows and Android with a customizable start page and local profiles. Keep class notes, developer tools and personal bookmarks in their own spaces. Try the web edition without an account or installation.

**[Try the web demo](https://velora-visualdevops7355.insightfulcherry128.chatgpt.site/?v=23)** · **[Windows & Android previews](https://github.com/visualdevops7355/visualdevops7355/releases/tag/velora-v0.24.0-preview)** · [Download project ZIP](https://github.com/visualdevops7355/visualdevops7355/archive/refs/heads/velora.zip) · [Test guide](docs/TESTING.md) · [Report a bug](https://github.com/visualdevops7355/visualdevops7355/issues/new?title=%5BVelora%5D%20&body=**Device%2C%20OS%20and%20browser%20version**%0A%0A**Where%20I%20tested**%0AWindows%20%2F%20Android%20%2F%20web%0A%0A**Steps%20to%20reproduce**%0A1.%20%0A2.%20%0A%0A**Expected**%0A%0A**Actual**%0A%0APlease%20remove%20personal%20information%20and%20private%20links%20from%20screenshots.)

[![Velora desktop start page with a sunset wallpaper, clock, weather and shortcuts](docs/home.png)](https://velora-visualdevops7355.insightfulcherry128.chatgpt.site/?v=23)

## Take a one-minute tour

1. Open the **three-dot menu → Bookmarks → Add a web address**. Save `https://example.org` in **Personal**.
2. Select the avatar beside the address bar. Choose **Add Velora profile**, name it **College**, pick an avatar and select **Create and switch**.
3. Open **Bookmarks** again. The list starts empty in your new profile. Give College its own wallpaper and accent under **Customize → Wallpapers**.
4. Switch back to **Personal**. Your first bookmark is still there. Reload to check which settings persist.

<details>
<summary>See the mobile layout and profile switcher</summary>

<p align="center">
  <img src="docs/mobile.png" alt="Velora home screen at phone width" width="38%">
  <img src="docs/profiles.png" alt="College and Personal in the local profile selector" width="38%">
</p>

</details>

## What you can test

| Area | Features |
| --- | --- |
| Start page | Analog clock, city weather, photo wallpapers, accent colors, shortcuts and reminders |
| Organization | Ten avatar choices, separate bookmark lists, tab groups, pinned tabs and session restore |
| Search | Configurable search engines, HTTPS address entry and a local image preview before Google Lens submission |
| Portability | Bookmark import and export, plus a single HTML file for trying the interface locally |

## Get the app

| Edition | Download | How websites open |
| --- | --- | --- |
| Windows x64 · 0.24 preview | [Setup EXE](https://github.com/visualdevops7355/visualdevops7355/releases/download/velora-v0.24.0-preview/Velora-0.24.0-Setup-x64.exe) | In Electron views inside the app |
| Android 10+ · 0.24 preview | [Android APK](https://github.com/visualdevops7355/visualdevops7355/releases/download/velora-v0.24.0-preview/Velora-0.24.0-Android.apk) | In Android System WebView |
| Web · 0.23 | [Single HTML file](https://github.com/visualdevops7355/visualdevops7355/releases/download/velora-v0.24.0-preview/Velora-Web.html) | In a separate tab of your regular browser |

**Preview builds for testing.** The EXE and APK have temporary test signatures. Use sample data. [Build instructions and limitations](docs/NATIVE.md) · [SHA-256 checksums](https://github.com/visualdevops7355/visualdevops7355/releases/download/velora-v0.24.0-preview/SHA256SUMS.txt)

## Run it locally

**Quick start** — [download the ZIP](https://github.com/visualdevops7355/visualdevops7355/archive/refs/heads/velora.zip), extract it and open `dist/Velora.html` in Chrome. The interface and built-in wallpapers are bundled in that file. Weather, search and external websites need a connection. Browser storage rules for local files can vary.

**From source** — use Git, Node.js 24 and Python 3.

```sh
git clone --branch velora --single-branch https://github.com/visualdevops7355/visualdevops7355.git velora
cd velora
node tools/verify.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory web
```

Open [127.0.0.1:8080](http://127.0.0.1:8080/). On Windows, use `py -3` in place of `python3` if needed. Rebuild the single-file version with `node tools/portable.mjs`.

## Engineering notes

The web demo runs in HTML, CSS and JavaScript. Profile-specific keys keep local preferences and bookmarks apart. IndexedDB stores uploaded wallpapers. A Playwright suite exercises Chrome at desktop and phone widths and checks the portable build.

[Architecture and data flow](docs/ARCHITECTURE.md) · [Browser tests](tests/browser.mjs) · [GitHub Actions runs](https://github.com/visualdevops7355/visualdevops7355/actions?query=branch%3Avelora) · [Icon notices](web/NOTICE.txt)

## Privacy

Anyone using the same browser can switch between Velora profiles. Clearing site data can remove your saved changes. Export bookmarks before resetting the demo. Weather data comes from Open-Meteo. Searches open through the selected provider. Image search sends the chosen photo to Google only when you submit it.

Built by [Vishal](https://github.com/visualdevops7355) · Also explore [CampusHub](https://github.com/visualdevops7355/CampusHub).
