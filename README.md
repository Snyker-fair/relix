<p align="center"><img src="brand/relix-logo.png" alt="Relix" width="360"></p>

<p align="center"><strong>Your relics, ready to play.</strong><br>
A game launcher for emulators on Xbox Series X|S in Developer Mode.</p>

<p align="center">
  <a href="https://github.com/Snyker-fair/relix/actions/workflows/ci.yml"><img src="https://github.com/Snyker-fair/relix/actions/workflows/ci.yml/badge.svg" alt="Tests"></a>
  <a href="https://github.com/Snyker-fair/relix/releases/latest"><img src="https://img.shields.io/github/v/release/Snyker-fair/relix" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-blue" alt="GPL-3.0"></a>
  <a href="https://ko-fi.com/snyker"><img src="https://img.shields.io/badge/Ko--fi-support_Relix-FF5E5B?logo=kofi&logoColor=white" alt="Support Relix on Ko-fi"></a>
</p>

<p align="center">
  <a href="https://snyker-fair.github.io/relix/"><b>Try the demo in your browser</b></a> ·
  <a href="https://github.com/Snyker-fair/relix/releases/latest">Download</a> ·
  <a href="README.es.md">Leer en español</a>
</p>

<p align="center"><img src="docs/media/tour.webp" alt="A short tour of Relix: home, a console's library, a game's sheet, the game menu, Surprise me and Options" width="860"></p>

Relix scans the `roms` folder on your USB drive, lists every game under its
console and opens it in the right emulator — RetroArch, XBSX2, PPSSPP, Xenia
and more. It downloads covers straight from the console, keeps your favorites,
collections and playtime on the USB drive, and when something is missing it
tells you exactly what and opens a step-by-step guide to fix it. It reads and
writes the same folders as [ES-DE](https://es-de.org), so you can scrape on
your PC and play on the TV.

It is designed to be read from three meters away and driven with a controller:
big type, a shelf in each console's color with your games' boxes standing on it,
and a hint bar that always says what each button does.

> **Before you start:** Relix is not affiliated with Microsoft, Sony, Nintendo,
> Sega or the emulator authors. It does not include games, BIOS files or keys:
> those must come from consoles and discs you own. It only runs on an Xbox in
> **Developer Mode**; it is not a Microsoft Store app.

## Features

- **Your whole library, on a shelf.** Every box whole and with its console's shape.
  A channel per console, in the order you choose (*≡ › Consoles*, **X**),
  Favorites, Collections and *Continue playing*.
  Twelve consoles: PS1, PS2, PSP, SNES, N64,
  GBA, GameCube, Wii U, 3DS, Mega Drive, Dreamcast and Xbox 360.
- **Copy and scan, that's all.** Scanning a console in *≡ › Library* also
  brings its games' covers from
  [libretro-thumbnails](https://github.com/libretro-thumbnails) (the ones
  RetroArch uses) and the descriptions Wikipedia is sure about. When a file name
  is ambiguous, Relix doesn't guess: it asks you to pick from the closest matches.
  A PS1 or Dreamcast game on several discs needs nothing extra either: copy each
  disc and Relix shows one game and makes the list to change discs.
- **Game info from Wikipedia.** For the games ES-DE didn't scrape: *Y › Find
  info…*, or *≡ › Library › Game info* for all of them, adds the description,
  year, genre, developer and publisher from
  [Wikidata](https://www.wikidata.org) and [Wikipedia](https://www.wikipedia.org)
  to ES-DE's `gamelist.xml`, in Spanish or English. No accounts or keys, and
  nothing already there is replaced.
- **Standard file names.** *Y › Rename file…* (or *≡ › Library › File names*
  for every file at once) renames `kh2.iso` to `Kingdom Hearts II (USA).iso`,
  picking from libretro's names with their covers or typing it. Its other discs,
  ES-DE images, `gamelist.xml` entry, RetroArch saves on the USB drive,
  collections and playtime move with it.
- **Pick your emulator.** A recommended emulator per console, a different one
  per console in Options, or per game with *Open with…*. Relix asks the Xbox
  which emulators are installed.
- **Find games fast.** Search across every console with an on-screen keyboard,
  jump by letter with the triggers, sort (A–Z, recent, most played, year) and
  filter by genre. Can't choose? *Surprise me* (the die on the home
  screen, or the left stick inside a console) picks one, almost always one you
  haven't played. Games a scan brings are tagged *New*.
- **A living game page.** Behind the box, framed: fan art and logo when ES-DE
  scraped them, a screenshot from libretro when it didn't. No video previews: they
  would cost more memory and smoothness than Relix can spare. Click the
  right stick (or *Y › Game sheet*) for the full sheet: the box in big, the whole
  description, every detail and your weeks with that game.
- **Playtime.** Time and sessions per game, counted whether you quit from the
  emulator or come back with the Xbox button, and your last 8 weeks, your months,
  your consoles and your top games in *Options › Your time*. Relix uses it for you: a game you left
  a month ago shows up in *Continue playing* ("Back to it?"), each console says
  your hours with it, a notice tells you how last month went, and the
  screensaver shows your games more often. If the Xbox closed Relix while you
  played, it opens again where you were: the same library, with that game
  focused.
- **It tells you what's wrong.** *Checkup* verifies the USB drive, free space,
  missing emulators and BIOS files (per region of your PS1 games), and whether
  Relix is set as App in Dev Home. If a game closes right after launching, Relix
  tells you which BIOS or core to check. Every console has a guide: what to
  install from DevStore, which files it needs and where they go.
- **Your data travels with the USB drive.** Favorites, collections, playtime and
  settings are saved to `relix\data.json`, with the previous copy and a daily
  backup for a week. Reinstall Relix or move to another Xbox and it's all there.
- **Diagnostic log.** Every launch (with its exact URI), how it came back, every
  error and how much memory Relix uses, in `relix\log.txt` and on screen in
  Checkup.
- **English and Spanish**, automatic from the console language. **Light and dark
  themes**, with an automatic mode for the evening. A **screensaver** with your
  games, and a **new version notice** when a release is out.

<table>
  <tr>
    <td><img src="docs/media/home.png" alt="Home: a console's wall with its games standing on the board, the row of consoles and Continue playing"></td>
    <td><img src="docs/media/library.png" alt="A console's library: the focused game on the wall, the rest on their shelves, with the New tags"></td>
  </tr>
  <tr>
    <td><img src="docs/media/sheet.png" alt="A game's full sheet: its box in big, every detail, the description and your weeks with it"></td>
    <td><img src="docs/media/game-menu.png" alt="Game menu: play, game sheet, favorites, collections, cover, rename, hide, sort"></td>
  </tr>
  <tr>
    <td><img src="docs/media/welcome-app.png" alt="Welcome tour: each step puts its piece on the shelf; here, Relix as App, with how to change it in Dev Home"></td>
    <td><img src="docs/media/checkup.png" alt="Checkup: what is missing and the guide that fixes it"></td>
  </tr>
  <tr>
    <td><img src="docs/media/guide.png" alt="Guide for a console: install the emulator, files and settings, your games"></td>
    <td><img src="docs/media/library-dark.png" alt="The dark theme"></td>
  </tr>
</table>

The covers in these screenshots are Relix's own color covers; the demo and the
console show the real ones from libretro.

## Install

You need an Xbox Series X|S in
[Developer Mode](https://learn.microsoft.com/windows/uwp/xbox-apps/devkit-activation),
a USB drive and a PC on the same network.

1. From the [latest release](https://github.com/Snyker-fair/relix/releases/latest),
   download the `.msix` package and the dependencies `.zip`, and extract the zip.
2. Open the **Device Portal** (the address Dev Home shows) › **My games & apps** ›
   **Add**. Pick the `.msix`, then add the files from the dependencies folder
   when it asks for them.
3. **Switch Relix to App, the step that matters most.** Dev Home installs it as
   **Game**, and as Game the Xbox closes Relix every time a game opens, so it
   loads everything again when you come back. As **App** the Xbox only pauses it,
   and you're back the moment you quit the game. In **Dev Home**, highlight Relix
   (without opening it) › View button ⧉ › **View details** › **App type** ›
   **App**, then open Relix. The welcome tour checks it first, and **Options ›
   Checkup** counts it as something to fix until it's App. (The emulators do go
   as Game: their guides say how.)
4. On the PC, create a folder per console on the USB drive: `E:\roms\psx`,
   `E:\roms\ps2`, `E:\roms\snes`… (ES-DE names) and copy your games there.
5. Plug the drive into the Xbox and open Relix. The welcome tour and
   **Options › Checkup** tell you which emulators and BIOS files are missing,
   and each console's guide explains how to install them from DevStore.

To update, install the new `.msix` the same way: your data lives on the USB
drive. Relix lets you know when a new version is out.

## How it works

```mermaid
flowchart LR
  subgraph xbox["Xbox Series X|S · Developer Mode"]
    subgraph app["Relix · UWP app"]
      ui["Interface<br/>Svelte 5 in WebView2"]
      shell["Shell<br/>C#"]
      ui <-->|"postMessage<br/>{ id, type, payload }"| shell
    end
    usb[("USB drive<br/>roms · ES-DE · relix")]
    emu["Emulator<br/>RetroArch · XBSX2 · PPSSPP…"]
    shell <--> usb
    shell -->|"LaunchUriAsync<br/>xbsx2:?cmd=…&launchOnExit=relix:"| emu
    emu -->|"relix: on exit"| shell
  end
  shell -.->|"covers"| libretro["thumbnails.libretro.com"]
  ui -.->|"new version?"| github["GitHub Releases"]
  ui -.->|"game info"| wiki["Wikidata · Wikipedia"]
```

- **Launching a game is opening a URI.** Each emulator registers a protocol
  (`retroarch:`, `xbsx2:`, `ppsspp:`…); Relix builds the command line with the
  game's path and `launchOnExit=relix:`, so the Xbox comes back to Relix when the
  emulator closes. It's the same format other Xbox frontends use (see
  `src/lib/core/launchUri.js`).
- **The shell is small and does the native work**: reads the USB drive (UWP's
  removable storage), lists files, downloads and resizes covers, writes your data
  atomically, reads the controller with `Windows.Gaming.Input` (no mouse mode,
  no WebView2 focus bugs) and serves the interface from `https://relix.example`
  without touching the network.
- **The interface does everything else** and also runs in a regular browser with
  test data — that's the [demo](https://snyker-fair.github.io/relix/).

### Design decisions

- **WebView2 + Svelte instead of XAML.** The interface iterates in the browser
  with hot reload and is debugged with Edge DevTools from the PC. Svelte compiles
  to small, fast JavaScript — the Xbox runs the UI while emulators fight for
  memory.
- **Pure logic, tested.** Everything that decides something — matching covers,
  building URIs, choosing which copy of your data wins, the checkup rules, version
  comparison — lives in `src/lib/core/` without any UI, covered by 240+ tests.
- **ES-DE compatible on purpose.** Relix reads ES-DE's gamelists and media and
  writes covers and collections where ES-DE expects them. One USB drive works on
  the PC and on the Xbox, and nothing needs converting.
- **Data on the USB drive, not in the app.** UWP app data disappears when you
  uninstall; a dev-mode app gets reinstalled often. `data.json` is written
  through a temporary file, keeps the previous version and daily backups, and
  Relix picks the newest copy that is valid.
- **Say what's wrong, not just that something failed.** An emulator never tells
  Relix why it closed, so Relix infers it (closed within 15 s = didn't start)
  and points at the likely cause; Checkup turns each problem into a guide.
- **Translations without keys.** Strings are written in Spanish in the code and
  go through `t()`; `src/lib/i18n/en.js` maps each to English. The code stays
  readable, and a test fails if any string — including dynamic ones like guide
  steps — is missing its translation.

## Development

```bash
npm install
npm run dev            # the interface in your browser, with test data
npm run check          # types, from the JSDoc (svelte-check)
npm test               # logic and translation tests (vitest)
npm run e2e            # the interface in Chromium, driven like a controller (Playwright)
npm run build          # dist/ for the UWP package
npm run build:single   # dist-single/index.html, self-contained (the demo)
npm run build:shell    # builds and copies the interface into the Visual Studio project
node scripts/i18n.mjs  # strings missing their English translation, and leftovers in en.js
RELIX_LIVE=1 npx vitest run tests/gameInfo.live.test.js  # game info against the real Wikidata (needs internet)
```

In the browser: arrow keys, Enter (A), Esc (B), X, Y, Q/E (LB/RB), Z/C (LT/RT),
V (View) and M (Menu). An Xbox controller plugged into the PC works too.

```
src/
  lib/core/     pure logic with tests: platforms, launch URIs, ES-DE, covers,
                search, sorting, your data, checkup, guides, updates…
  lib/demo/     the shell's side in the browser: the demo's games, "USB drive" and Xbox
  lib/i18n/     t(), tn(), plural() and the English catalog
  lib/ui/       stores and shared components (controller input, sounds, covers…)
  screens/      Home, Library, Search, GameMenu, Options, Guide, Welcome…
                (screens/options: each section of Options)
  mock/         ES-DE gamelists and libretro names for the demo and tests
shell/          the C# shell (RelixShell) and its Visual Studio project
tests/          vitest; tests/e2e: Playwright on the demo
docs/           build and on-TV test guides, README media
brand/          logo, app icons and brand guide
```

Commits follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).
Every push runs the types, the tests, the interface in Chromium and both builds
on GitHub Actions; `main` deploys the demo to GitHub Pages, and every `v*` tag
builds and signs the Xbox package as a draft release, published by hand after
testing it on the console. The guides:
how the shell works ([`shell/README.md`](shell/README.md)), building and
releasing ([`docs/BUILDING.md`](docs/BUILDING.md)) and what to test on the TV
([`docs/TESTING.md`](docs/TESTING.md)).

### Translations

The interface is written in Spanish and translated to English in
`src/lib/i18n/en.js`:

```js
t('Seguir jugando')                        // "Continue playing"
t('Juego {n} de {total}', { n, total })    // "Game 3 of 9"
tn(n, '{n} juego nuevo', '{n} juegos nuevos')
plural(n, 'juego', 'juegos')               // "3 games"
```

`node scripts/i18n.mjs` lists the strings still missing their English version,
ready to copy into `en.js`, and the entries in `en.js` the code no longer has.
`tests/i18n.test.js` fails if one is missing or left over, if the `{names}` don't
match, or if a guide, a checkup item or a notice is left untranslated.

## Folders on the USB drive

| What | Where |
|---|---|
| Games | `E:\roms\<console>\` (ES-DE names: `psx`, `ps2`, `psp`, `snes`, `n64`, `gba`, `gc`, `wiiu`, `n3ds`, `megadrive`, `dreamcast`, `xbox360`; also `ps1`, `genesis`, `3ds`, `dc`…) |
| Gamelists | `E:\ES-DE\gamelists\<console>\gamelist.xml` (the first time Relix adds game info or renames a game, the original stays as `gamelist.xml.relix-backup`) |
| Covers | `E:\ES-DE\downloaded_media\<console>\covers\` (ES-DE's and the ones Relix downloads) |
| Backgrounds and logos | `…\fanart\`, `…\screenshots\`, `…\marquees\` (from ES-DE) |
| Collections | `E:\ES-DE\collections\custom-<Name>.cfg` (ES-DE sees them too) |
| Your data | `E:\relix\data.json`, `data.previous.json` and `backups\` (last 7 days) |
| Diagnostic log | `E:\relix\log.txt` (and `log.previous.txt`) |
| Disc lists | `E:\relix\discs\<console>\` (the `.m3u` Relix makes for games on several discs) |
| Cache | `E:\relix\cache\` (libretro lists and thumbnails; safe to delete) |

Multi-disc PS1 and Dreamcast games need nothing extra: copy each disc
(`Game (USA) (Disc 1).chd`, `(Disc 2)`…) and Relix shows one game and makes its
`.m3u` in `E:\relix\discs` when you open it, so you change discs from the
emulator's menu. If you already have an `.m3u`, Relix uses yours. Xbox 360 and
Dreamcast games can live in a folder per game (`Halo 3 (USA)\default.xex`): the
name comes from the folder.

**Restore a backup:** on the PC, copy the `backups\data-<day>.json` you want over
`E:\relix\data.json` and open Relix. When the file on the USB drive changes
outside the app (a backup, or another Xbox), Relix uses the one on the drive.

Drives used with Relix 1.0.0 have Spanish names (`datos.json`, `respaldos\`,
`registro.txt`): Relix 1.1.0 renames them the first time it opens the drive,
without overwriting or deleting anything.

### Backgrounds and logos with ES-DE (on the PC)

Relix doesn't scrape on its own (ScreenScraper asks for a developer key): it uses
what ES-DE leaves on the USB drive. Once per console:

1. Install [ES-DE](https://es-de.org) on the PC and create a free
   [ScreenScraper](https://www.screenscraper.fr) account: with an account, ES-DE
   scrapes faster and with a bigger daily quota.
2. Plug in the USB drive and let ES-DE use `E:\roms` as its ROM folder (it asks
   the first time). That way ES-DE's files have the same names the Xbox sees.
3. ES-DE menu → **SCRAPER**:
   - **SCRAPE FROM**: ScreenScraper.
   - **ACCOUNT SETTINGS**: turn on **USE THIS ACCOUNT FOR SCREENSCRAPER** and type
     your username and password.
   - **CONTENT SETTINGS**: leave on *fan art*, *marquee (wheel)* (the logo),
     *screenshots*, *box covers* and *other metadata* (description and genre,
     which the filters use). Turn off *videos*: Relix doesn't play them, and
     each one weighs 5 to 20 MB on the USB drive.
   - **SCRAPE THESE SYSTEMS**: the consoles you want → **START**.
4. From ES-DE's data folder on the PC (with the installer,
   `C:\Users\<your user>\ES-DE`), copy the `downloaded_media` and `gamelists`
   folders into `E:\ES-DE\` on the USB drive. If Windows asks, merge the folders:
   the covers Relix downloaded are already there.
5. Open Relix: it reads the backgrounds and logos when it starts.

## Emulators

The first one is the recommended one. RetroArch cores open with `retroarch:`;
standalone protocols are the ones [RetroPass](https://github.com/retropassdev/RetroPass) uses.

| Console | Emulators |
|---|---|
| PS1 | RetroArch SwanStation, RetroArch Beetle PSX HW, DuckStation |
| PS2 | XBSX2 |
| PSP | PPSSPP, RetroArch PPSSPP |
| SNES | RetroArch Snes9x, RetroArch bsnes |
| N64 | RetroArch Mupen64Plus-Next, RetroArch ParaLLEl N64 |
| GBA | RetroArch mGBA, gpSP, VBA-M |
| GameCube | RetroArch Dolphin, Dolphin |
| Wii U | Cemu, opened from Dev Home (it doesn't register a protocol yet) |
| 3DS | RetroArch 3DS, Panda3DS (both experimental) |
| Mega Drive | RetroArch Genesis Plus GX, RetroArch PicoDrive |
| Dreamcast | RetroArch Flycast, Flycast |
| Xbox 360 | Xenia Canary, Xenia |

Some standalone emulators don't open Relix by themselves when they close. Come
back from Home: Relix picks up where you were and adds the time you played.

Switch will join when an emulator with a launch protocol becomes playable.

## Controls

| Button | Action |
|---|---|
| A | Open / play |
| B | Back |
| X | Favorite (in search: delete a letter; in Options › Consoles: move a console) |
| Y | Game menu: play, game sheet, open with…, favorite, collections, change cover, rename, find info, hide, sort, filter (on *Continue playing*: remove it from there). In Options › Consoles, or in a console without games: its guide |
| Right stick (click) | The game's full sheet |
| Left stick (click) | Inside a console or collection: Surprise me, among its games |
| LB / RB | Previous / next console |
| LT / RT | Previous / next letter (or year) |
| View ⧉ | Search every console |
| Menu ≡ | Options |

## Support Relix

Relix is free and will stay free. If it's useful to you and you'd like to help
it keep growing, you can buy me a coffee on [Ko-fi](https://ko-fi.com/snyker).
It's entirely voluntary: Relix is exactly the same with or without a donation.

## License

Relix is free software under the [GPL-3.0](LICENSE) (or, at your option, any
later version): you can use, study, modify and share it. If you distribute a
modified version, it must carry the same license and its source code. It comes
with no warranty.

It uses the [Baloo 2](https://fonts.google.com/specimen/Baloo+2) and
[Nunito](https://fonts.google.com/specimen/Nunito) typefaces (SIL Open Font
License). Covers come from [libretro-thumbnails](https://github.com/libretro-thumbnails)
and are downloaded on the console; none are included in this repository. Game
info comes from [Wikidata](https://www.wikidata.org) (CC0) and the descriptions
from [Wikipedia](https://www.wikipedia.org) (CC BY-SA 4.0): each one keeps its
credit at the end.
Console and emulator names are trademarks of their owners and are only used to
say what Relix works with. Console icons are hand-drawn and don't use logos.

Made by **[snyker-fair](https://github.com/Snyker-fair)**. Found a bug? On the
PC, open an [issue](https://github.com/Snyker-fair/relix/issues/new/choose) and
attach `relix\log.txt` from your USB drive. Ideas and code
are welcome too: [`CONTRIBUTING.md`](CONTRIBUTING.md) says what guides Relix.
