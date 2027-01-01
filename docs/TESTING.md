# Testing Velora 0.23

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

## Report a reproducible bug

[Open a Velora issue](https://github.com/visualdevops7355/visualdevops7355/issues/new?title=%5BVelora%5D%20). Include your operating system, browser version and screen size, then list the exact steps, expected result and actual result. Redact personal information from screenshots. Never include passwords, saved private URLs, cookies or tokens.

## Scope

The Windows package uses a test signature. Android startup and recovery have not been validated on physical devices. Use the web demo for public testing.
