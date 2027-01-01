# Velora Browser

A browser project for Windows and Android with a personal start page, local profiles, tab groups and bookmarks. Try the interface from a regular browser without installing anything.

**[Open the interactive demo](https://velora-visualdevops7355.insightfulcherry128.chatgpt.site/?v=23)** · [Test guide](docs/TESTING.md) · [Report an issue](https://github.com/visualdevops7355/visualdevops7355/issues/new?title=%5BVelora%5D%20)

## Try it in a minute

1. Choose the avatar beside the address bar. Create a **College** profile and pick a new picture.
2. Open **Customize** and choose another wallpaper. Add a shortcut or a reminder.
3. Open **Bookmarks** from the three-dot menu. Save a link, then switch back to **Personal**. Your new bookmarks and settings belong to the College profile.
4. Return to **College** and reload to check what persists.

The web demo opens external pages in separate tabs. It uses the browser's storage on the current device. A local profile is a way to organize your work. Anyone on the same device can switch profiles.

## Platforms

| Edition | Technology | Scope |
| --- | --- | --- |
| Web demo | HTML, CSS and JavaScript | Test the start page, profiles, saved links, appearance and tab controls. |
| Windows | Electron and Chromium | Desktop browsing, split view, workspaces and keyboard shortcuts. Internal test build. |
| Android | Java and Android System WebView | Native navigation and camera or file-picker integration. Device validation is ongoing. |

## Web development

Use Node.js 22 or newer. The snapshot tool retrieves the static website files from the official public demo and validates the expected version, file types and page controls. It never reads browser data. Use it only if the web directory is absent.

```sh
node tools/snapshot.mjs
node tools/verify.mjs
python -m http.server 8080 --bind 127.0.0.1 --directory web
```

Open [localhost:8080](http://127.0.0.1:8080/). Local storage is scoped to the browser origin.

## Data and privacy

Bookmarks, shortcuts, appearance and reminders are stored locally. Web searches go to the chosen search engine. Weather uses Open-Meteo. Image search displays a local preview before you choose whether to submit the image to Google Lens.

Built by [Vishal](https://github.com/visualdevops7355). Also see [CampusHub](https://github.com/visualdevops7355/CampusHub).
