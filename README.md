<p align="center">
  <img src="icons/icon-128.png" width="96" height="96" alt="Humble Helper icon">
</p>

<h1 align="center">Humble Helper</h1>

<p align="center">
  <strong>See which Humble Bundle games you already own on Steam, before you pay.</strong><br>
  A free, open-source Firefox and Chrome extension. No account, no tracking, no server.
</p>

<p align="center">
  <a href="https://addons.mozilla.org/firefox/addon/humble-helper/"><img alt="Firefox Add-ons version" src="https://img.shields.io/amo/v/humble-helper?label=Firefox%20Add-ons&logo=firefoxbrowser&logoColor=white&color=ff7139"></a>
  <a href="https://github.com/codingsemen/humble-helper/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/codingsemen/humble-helper?label=release"></a>
  <a href="https://github.com/codingsemen/humble-helper/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/codingsemen/humble-helper/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/codingsemen/humble-helper"></a>
</p>

<p align="center">
  <a href="https://addons.mozilla.org/firefox/addon/humble-helper/"><strong>Install for Firefox</strong></a>
  &nbsp;·&nbsp;
  <a href="#chrome">Install for Chrome</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/codingsemen/humble-helper/issues/new/choose">Report a problem</a>
</p>

---

Humble bundles mix games you want with games you bought three sales ago. Humble Helper checks every Steam item in a bundle against your own Steam library and wishlist, marks the results right on the bundle page and keeps an eye on new bundles for you. It can also set your preferred developer, charity and Humble split at checkout.

## What it does

### Spot what you already own

Open any Humble game bundle and each Steam item is labelled in place, with a summary line such as `Steam: 7 owned · 2 wishlisted · 1 not matched` under the bundle title.

<p align="center">
  <img width="560" src="docs/images/owned.png" alt="Humble bundle cards with green Owned on Steam labels on the games already in the Steam library">
</p>

| Label | Meaning |
| --- | --- |
| **Owned on Steam** | The game or DLC is in your Steam library. The card is dimmed by default so new-to-you items stand out. |
| **Base game owned** | The bundle sells an edition (for example *Frostpunk: Game of the Year Edition*) and you own the base game. The card also shows how many of the game's add-ons you own, such as *Add-ons owned: 3 of 7*. It only counts as fully owned once you have every add-on. |
| **Wishlist** | The item is on your Steam wishlist. |
| **Not matched** | No Steam app could be identified with confidence. Humble Helper prefers no answer over a wrong one, so check these yourself. |

### Never miss a bundle

<img align="right" width="300" src="docs/images/popup.png" alt="Toolbar popup listing current Humble game bundles with artwork, tags, item counts and end dates">

The toolbar popup lists every active Humble game bundle with artwork, item count, a rough genre tag and how long it has left. New bundles are highlighted in the list and counted on the toolbar badge until you open the popup. The catalog refreshes when the browser starts and every hour after that.

The same popup shows your Steam snapshot, with owned and wishlist counts and when they were last updated.

<br clear="right">

### Set your donation split once

<img align="right" width="300" src="docs/images/donation.png" alt="Humble checkout with the custom donation sliders set automatically">

Choose a developer, charity and Humble split in the settings (default `50 / 50 / 0`). When Humble shows its custom allocation sliders, Humble Helper moves them to your split and keeps Humble's required minimum share. If the checkout does not look exactly as expected, it does nothing. Always check the final split before you pay.

<br clear="right">

## Install

### Firefox

Install it from [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/humble-helper/). Updates arrive automatically. Firefox for Android is supported as well.

### Chrome

Humble Helper is not on the Chrome Web Store yet. Until it is:

1. Download `humble-helper-<version>-chrome.zip` from the [latest release](https://github.com/codingsemen/humble-helper/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select the unzipped folder.

Chrome does not update unpacked extensions, so repeat this for new releases. Every release lists `SHA256SUMS` for checking the download.

### First run

Sign in to [Steam](https://store.steampowered.com/) in the same browser, then open any [Humble game bundle](https://www.humblebundle.com/bundles). The first visit looks up the bundle's titles on Steam. Later visits use the cached matches and are instant.

## Privacy

Humble Helper reads your Steam library through your existing Steam sign-in in this browser and keeps everything on your device.

- **Stays local:** your owned and wishlisted app IDs live only in the extension's own browser storage. Bundle pages and the popup only ever see counts.
- **Talks to Steam and Humble only:** your Steam cookies go to Steam's own account endpoint and nowhere else. Title lookups use Steam's public search without cookies, and only for bundle titles not seen before.
- **No extras:** no analytics, ads, remote code or server of our own.

Labels are added to Humble's page, so Humble's own scripts could see them, just as they see the page itself. The store [privacy disclosure](store/chrome/privacy.md) has the full details.

## FAQ

**A game I own shows "Not matched".**
Humble and Steam sometimes name the same game differently. Please [open an issue](https://github.com/codingsemen/humble-helper/issues/new/choose) with the bundle link and the item name. Matches are added carefully so that remakes, sequels and demos are never mixed up with the original.

**Nothing is marked at all.**
Open the popup and check the Steam snapshot. If it says you are signed out, sign in to Steam in this browser and press **Refresh**.

**I bought a game minutes ago and it is not marked yet.**
The Steam snapshot refreshes every six hours. Press **Refresh** in the popup to update it right away.

**Does it work on books and software bundles?**
The donation split works on all Humble bundles. Steam labels only appear for Steam items, which are almost always in game bundles.

## Development

Requirements: Node.js 22 or newer and pnpm. Corepack installs the pinned pnpm version.

```bash
corepack enable
pnpm install
pnpm test            # unit and DOM tests
pnpm run check       # syntax check
pnpm run lint        # Mozilla's add-on linter
pnpm run build       # dist/ and artifacts/ for both browsers
```

To try a change, run `pnpm run prepare:build` and load it unpacked:

- **Firefox:** `about:debugging#/runtime/this-firefox`, then **Load Temporary Add-on**, then `dist/firefox/manifest.json`.
- **Chrome:** `chrome://extensions`, then **Developer mode** and **Load unpacked**, then `dist/chrome`.

| Path | Purpose |
| --- | --- |
| `background.js` | Steam snapshot, title matching and cache, bundle catalog, settings |
| `content/humble.js` | Reads bundle pages and draws the labels |
| `content/page-donation.js` | Applies the donation split on Humble's checkout |
| `popup.*`, `options.*` | Toolbar popup and settings page |
| `shared.js` | Parsing and matching helpers used everywhere |

Releases are fully automated. Every merge to `main` that changes the extension is versioned, tagged, published on GitHub and submitted to Firefox Add-ons by CI. See [publish.md](publish.md) for the pipeline and [docs/BRANCHING.md](docs/BRANCHING.md) for branch and commit conventions.

## Contributing

Bug reports, feature ideas and pull requests are welcome. Use the [issue templates](https://github.com/codingsemen/humble-helper/issues/new/choose), and read [CONTRIBUTING.md](CONTRIBUTING.md) before a larger change. Human-written and AI-assisted contributions are both accepted. Please test and disclose generated changes you have not reviewed yourself. Security issues go through [SECURITY.md](SECURITY.md).

## Project provenance

The repository owner did not write the implementation by hand. It was designed, implemented, debugged and documented with AI coding agents, under the owner's direction and testing. This is informational, not a warranty. Review the code as you would any community-maintained extension.

## License

[MIT](LICENSE). Humble Helper is a personal project and is not affiliated with Humble Bundle, Valve, Mozilla or Google.
