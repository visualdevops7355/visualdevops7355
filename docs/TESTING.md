# Testing Velora

## Native preview 0.24

[Windows and Android downloads](https://github.com/visualdevops7355/visualdevops7355/releases/tag/velora-v0.24.0-preview) · [Build guide and known limits](NATIVE.md)

| Run | Coverage |
| --- | --- |
| [Windows x64](https://github.com/visualdevops7355/visualdevops7355/actions/runs/53165358505) | Install, open a real HTTPS page inside Velora, check that the page has no preload API or Node.js access, create and close a tab, go home and uninstall |
| [Windows signature](https://github.com/visualdevops7355/visualdevops7355/actions/runs/53254002117) | Match the build archive, the signed installer digest and the temporary certificate. Windows publisher trust is separate. |
| [Android API 35](https://github.com/visualdevops7355/visualdevops7355/actions/runs/53255336320) | Verify APK, install, start, open and close the menu, visit example.org, press Back, stop the app and verify two tabs on a cold launch with a separate Android instrumentation APK |
| [Shared interface](https://github.com/visualdevops7355/visualdevops7355/actions/runs/53165066407) | Check page state, menus, navigation and tab creation using simulated host messages on two screen sizes |

### Try these next on a test device

1. In **Personal**, bookmark a sample URL. Create **College** and verify the bookmark list starts empty. Return to **Personal** and reopen the bookmark.
2. Rotate an Android device on a web page or resize the desktop window. Check that the toolbar stays visible and the menu appears over the page.
3. Disconnect the network, load a new HTTPS address, then reconnect and reload. Record the exact page and what the Retry or Reload control did.
4. Select a sample image, check the preview and cancel. Test a camera only on a device where you can grant permission. Do not share private images.
5. Export a small bookmark list and import it into a new profile. Keep the exported file private.

## Web demo 0.23

**[Open the demo](https://velora-visualdevops7355.insightfulcherry128.chatgpt.site/?v=23)** in a regular browser window. No account is needed. Use example links and a non-sensitive image. The demo is separate from the Windows and Android test builds.

| Check | Steps | Expected result |
| --- | --- | --- |
| First visit | Open the demo in a fresh browser profile. | The start page opens with search, clock and profile controls. |
| Profile switching | Create a College profile, then change the search engine. Return to Personal. | Personal keeps its own search preferences. |
| Bookmarks | Choose Bookmarks in the three-dot menu. Save https://example.org and reload. | The link appears once in the selected profile. |
| Navigation | Enter a URL, use Back and Forward, then open another tab. | The active tab tracks its own navigation. The web demo opens external sites separately. |
| Appearance | Change wallpaper and accent. Check at phone and laptop widths. | Controls remain reachable and the choice persists after reload. |
| Image preview | Choose a sample photo with the camera icon, then close the dialog. | A preview appears before submission. The photo is not sent to Google on selection. |
| Transfer | Export test bookmarks and import them into a new local profile. | HTTPS links appear in the second profile. |
| Accessibility | Use Tab and Enter to open the menu. Use Escape to dismiss it. | Keyboard focus moves between controls and the dialog closes. |

## Automated checks

[View the Chrome test run](https://github.com/visualdevops7355/visualdevops7355/actions/runs/53156941429) · [Read the test](../tests/browser.mjs)

| Target | Viewports in CSS pixels |
| --- | --- |
| Public demo | 1360 × 850 and 390 × 844 |
| Local web server | 1360 × 850 and 390 × 844 |
| Portable HTML | 1180 × 780 |

Each run starts in a clean Chrome context. The test previews an image, adds a bookmark, switches profiles and verifies the bookmark is still present after switching back. It checks the generated search link, returns home, adds a shortcut and a reminder, changes the wallpaper and accent, reloads and opens another tab.

The clock and weather response use fixtures. Tests do not submit an image to Google, send a real search query to an external provider, grant camera access or exercise native installers. The narrow viewport tests the web layout on desktop Chrome. Check touch, camera and permissions separately on a phone.

### Reproduce the tests

Use Chrome, Node.js 24 and Python 3. From the project root, start the app in one terminal.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory web
```

In another terminal at the same directory, run the following commands.

```sh
node tools/portable.mjs
npm install --no-save --ignore-scripts --no-audit --no-fund playwright-core@1.57.0
node tests/browser.mjs
```

To check the hosted version as well, run `node tests/browser.mjs --live`. This uses temporary browser contexts and leaves the tester's regular browser profiles alone.

## Report a reproducible bug

[Open a Velora issue](https://github.com/visualdevops7355/visualdevops7355/issues/new?title=%5BVelora%5D%20&body=**Device%2C%20OS%20and%20browser%20version**%0A%0A**Where%20I%20tested**%0AWindows%20%2F%20Android%20%2F%20web%0A%0A**Steps%20to%20reproduce**%0A1.%20%0A2.%20%0A%0A**Expected**%0A%0A**Actual**%0A%0APlease%20remove%20personal%20information%20and%20private%20links%20from%20screenshots.). Include your operating system, browser version and screen size, then list the exact steps, expected result and actual result. Redact personal information from screenshots. Never include passwords, saved private URLs, cookies or tokens.

## Scope

The Windows installer and APK are test-signed. Phone-width Chrome tests and the Android emulator cover different things. The emulator test uses the app’s real WebViews and programmatically activates menu controls. A separate accessibility-based tap script returned inconsistent results when locating controls, so physical touch targets and camera hardware still need validation.
