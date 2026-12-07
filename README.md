<div align="center">

<img src="public/icon.svg" alt="" width="96" height="96">

# LittleWorld

**A calm, offline playground for children aged about 2 to 5.**
No ads, no accounts, no tracking, no scores.

[![Quality](https://github.com/mrftech/little-world/actions/workflows/ci.yml/badge.svg)](https://github.com/mrftech/little-world/actions/workflows/ci.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-green.svg)](LICENSE)

[![Download for Windows](https://img.shields.io/badge/Download_for_Windows-preview-355c43?style=for-the-badge)](https://github.com/mrftech/little-world/releases/latest/download/LittleWorld-Setup.exe)

![The LittleWorld welcome screen](docs/screenshots/welcome.jpg)

</div>

## What a child can do

| World | |
| --- | --- |
| **Magic Garden** | Flowers, vegetables, fruit, trees and tools, one at a time, together, or planted |
| **Animal Discovery** | Animals, babies and homes, each with a spoken name |
| **Shape Playground** | Free play, matching, building pictures, counting and patterns |
| **Rhythm Room** | Gentle notes on three instruments |

Names are spoken and shown in **English or Bangla (বাংলা)**; one button switches.

| ![Garden with Bangla names](docs/screenshots/garden-bangla.jpg) | ![Farm animals](docs/screenshots/animals.jpg) | ![Building a house from shapes](docs/screenshots/shapes-build.jpg) |
| :---: | :---: | :---: |
| Garden in Bangla | Animal Discovery | Shapes: build a house |

## Made for little hands and their grown-ups

- Nothing to lose or get wrong: no timers, no scores, no failure screens.
- Works offline once loaded, as an installable web app.
- Random key presses play gently instead of breaking things.
- Parent settings sit behind a two-second hold.
- Private by design: no backend, no database, no analytics. Preferences stay on the device.

## Run it

You need Node 22.22 or newer and pnpm 11.6.0. This project uses pnpm only.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

To try offline behaviour, run `pnpm run build` and then `pnpm run preview`.

An optional Windows app wraps the same build and adds a keyboard guard for young typists.
[Download the latest installer](https://github.com/mrftech/little-world/releases/latest/download/LittleWorld-Setup.exe)
(64-bit Windows, unsigned preview, does not update itself).
See [desktop/README.md](desktop/README.md).

## Check your changes

```sh
pnpm run typecheck
pnpm run lint
pnpm test
pnpm run build
pnpm run test:e2e:install
pnpm run test:e2e
```

## How it is built

React 19, TypeScript, Vite and React Router, deployed as static files.

```text
src/worlds/       the four worlds
src/components/   shared UI; all interactive controls live in components/ui
src/domain/       rules and content lists, including the Bangla names
src/services/     audio, preferences, fullscreen, offline
public/           pictures, voice clips, fonts
desktop/          Windows wrapper (.NET and WebView2)
docs/             product blueprint, research and development notes
```

More detail: [development notes](docs/development.md) and the [blueprint](docs/blueprint/README.md).

## Contributing

Contributions are welcome, and **Bangla corrections are especially wanted**: the names have not
yet been reviewed by a native speaker. See [CONTRIBUTING.md](CONTRIBUTING.md).
Report security problems privately, as described in [SECURITY.md](SECURITY.md).

## Safety note

LittleWorld is a play aid, not a device lock or a substitute for adult supervision.

## Licence

Source code: [MIT](LICENSE). Pictures, voices and the LittleWorld name and icon:
[all rights reserved](LICENSE-ASSETS.md). Third-party work: [notices](THIRD-PARTY-NOTICES.md).
