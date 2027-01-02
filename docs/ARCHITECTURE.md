# Velora architecture

[Open the demo](https://velora-visualdevops7355.insightfulcherry128.chatgpt.site/?v=23) · [Test the interface](TESTING.md) · [Project overview](../README.md)

## One interface, three environments

The web demo renders an external link after a search. The [Windows and Android hosts](NATIVE.md) use the same tab model to display the requested site in a separate page view inside Velora. Only the local interface receives the host API. A website has no reason to see the profile picker, reminders or wallpaper library.

## A profile switch from click to reload

When you select **College**, the profile picker saves the selected identifier and reloads the page. The new page resolves that identifier against its list of local profiles. Each feature then reads the values for the active profile. Returning to **Personal** changes which keys are read, so the previous set of bookmarks is available immediately.

This design makes it easy to switch between workspaces on one laptop. All profiles share one browser origin, so anyone using that browser can select another profile. Separate browser accounts or operating system users are more appropriate on a shared device with private data.

| Component | Responsibility |
| --- | --- |
| [index.html](../web/index.html) | Navigation, start page, accessible form controls and the image search dialog |
| [preview.js](../web/preview.js) | Profile registry, bookmark and preference storage, tab state, history and external link handling |
| [app.js](../web/app.js) | Renders the controls, processes user interactions, handles weather and keeps the start page up to date |
| [style.css](../web/style.css) | Responsive layout, themes, translucent controls, focus states and motion |
| [tools/verify.mjs](../tools/verify.mjs) | Checks the asset list, scripts, required controls and content policy before packaging |
| [tools/portable.mjs](../tools/portable.mjs) | Inlines scripts, styles, artwork and attribution, then calculates script hashes for the portable HTML |
| [tests/browser.mjs](../tests/browser.mjs) | Runs user interactions in isolated Chrome contexts with Playwright |

## Where the web demo sends data

- **Preferences and bookmarks** use Web Storage. The active profile for a tab can also be remembered in session storage. A newly opened browser, another origin and a separate device have independent storage.
- **Uploaded wallpapers** are resized in a canvas and saved in IndexedDB. Built-in backgrounds ship with the web edition.
- **Navigation** records an active tab and its history. A valid HTTPS address produces a link to the external page. Other input becomes a search using the selected provider. The **Open in browser** action opens the destination in a separate tab.
- **Weather** uses Open-Meteo for city search and forecasts. The selected coordinates are sent to the forecast service.
- **Image search** previews the selected file locally. Pressing **Search with Google Lens** submits it to Google. The automated suite closes the preview without submitting.
- **Reminders** appear on the home screen. Testing a reminder in this web edition requires an open page. Closed-browser notification delivery falls outside the web demo.

## Packaging and testing

The served version loads the files under `web/`. The single-file version embeds those assets in `dist/Velora.html`. The two versions have independent storage. Use the bookmark export and import controls to transfer a copy. Keep bookmark exports private.

On each push to the project branch, the [test workflow](../.github/workflows/tests.yml) builds the portable file, compares it to the committed copy, then executes the browser tests. Chrome uses a fixed time and a sample forecast to make the test deterministic. The [manual checklist](TESTING.md) covers additional interactions, including keyboard navigation and bookmark transfer.
