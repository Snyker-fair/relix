# Changelog

Each version's section becomes the notes of its GitHub release.

## [1.6.0] - unreleased

- **Your games, on a real shelf:** Relix looks like what it always said it was. Each
  console is a wall in its color with a board across it, and its games stand there
  with their boxes. On the home screen, up to five of the focused console's games;
  move to *Continue playing* and that game takes their place, with its screenshot
  framed behind it.
- **Covers aren't cut off anymore:** the sides of a Super Nintendo or Nintendo 64
  cover, and the top and bottom of a PSP one, didn't show in the library. Now every
  box is whole and has its console's shape, and in *Favorites* and your collections
  each one has a band with its console.
- **The game's sheet, with a much bigger box**, its time played under it and its
  details as text, easier to read from the sofa.
- **Long lists show their letters:** with 20 games or more, the alphabet is on the
  right with the letter you're on. **LT** and **RT** move through it, as always.
- **Your time has its own section** (*≡ › Your time*): your hours by week, this month
  and the last one, by console, and the six games you play the most. *About* keeps the
  version, the emulators and what's on your USB drive.
- **Options, all in view:** the sections are a list on the left (**LB** and **RB**, or
  **←** and then **↑ ↓**), and *Scan everything* and *Search all* are the first thing in
  theirs.
- **The first scan puts each console on the shelf** as it finds its games, and each
  step of the welcome tour puts its piece on it.
- **Coming back leaves you where you were:** after *Change cover…*, *Rename file…*,
  *Find info…*, Options or the search, the focus went to the first game. Now it stays
  on the one you were on.
- **The game menu shows all its options:** *Sort library* and *Filter* were below its
  edge, with nothing to say so.
- **The search shows every result**, not just the first 60, and the right stick opens
  the sheet of the one you're on.
- **Easier to tell apart:** pink is only for what has the focus and red for what has to
  be fixed; the button letters read better; names with letters like the one in "Ōkami"
  and names without spaces show well everywhere.
- **Lighter:** the blurred covers behind the screens are gone; they took memory and
  time for something you barely saw.

## [1.5.1] - unreleased

- **Libraries that wouldn't open:** if you chose an alternative emulator for a whole
  console in ES-DE, or one of its `gamelist.xml` was damaged, Relix showed no games
  at all. Now it reads ES-DE's file as it is and, if one really can't be read, only
  that console shows its games by their file names, and a notice says which one.
- **The time played always counts:** pressing A twice when opening a game opened it
  without counting its time. Now only **B** goes back from *Opening…*, and while
  the game is getting ready it really cancels it.
- **Consoles with lots of files:** only the games count toward the limit of 5,000
  files per console, not their music tracks (`.bin`), so no games are left out (scan
  that console again to see them). If one still goes over it, *≡ › Library* says so.
- **Nothing half-written:** collections, covers and thumbnails are saved the way your
  data already was, so unplugging the USB drive halfway leaves them as they were.
- **Your ES-DE original, always kept:** renaming a game also leaves
  `gamelist.xml.relix-backup` the first time. And if a name that only changes its
  capitals can't be finished, the file gets its old name back.
- **If the Xbox runs out of room for Relix's own storage**, your data comes first, and
  what goes to the USB drive is always the latest.
- **If the interface crashes**, Relix also recovers when the whole browser went down,
  and after three times in a minute it stops and says what to do instead of trying forever.

## [1.5.0] - 2026-11-15

- **Back to it?:** a game you gave 2 hours or more and haven't touched in a
  month takes the last place in *Continue playing*, as "Back to it? · 12 h". A
  different one each day, among the five you played most. **Y › Remove from
  Continue playing** leaves it out until you play it again.
- **Your month:** the first time Relix opens in a new month, a notice says how
  the last one went ("In October you played 14 h: mostly Okami (6 h), and you
  tried 3 new games"). *≡ › About* shows this month and the last one, next to
  your weeks.
- **Your hours on each console:** on the home screen, a console you've played
  says "45 h played" where its year went.
- **The screensaver, with your games:** the ones you play and the ones waiting
  to be picked back up come up more often; all of them show before any repeats.
- **Report a problem:** the *Diagnostic log* (*≡ › Checkup*) says where to
  report one from the PC, with the log file to attach.
- **Two notices at most when Relix opens:** what doesn't fit comes the next
  time, so the home screen isn't covered for half a minute.
- **Easier to read from the sofa:** the small texts are bigger, *Continue
  playing* has larger cards with their covers, the console tabs fade at the
  edge instead of looking cut, the game sheet's details close evenly, and the
  game menu sets apart what's about the whole library (sorting, filtering).
- **No QR codes:** the guides and the welcome tour show DevStore's address to
  type on the PC instead.

## [1.4.0] - 2026-10-23

- **"New" games:** the games a scan brings to a console get a *New* tag on their
  cover until you play them or for 14 days, and the home screen counts them
  ("10 games · 2 new"). The first scan of a console doesn't mark anything.
- **Games on several discs, ready to change discs:** copy Final Fantasy VII as
  three `.chd` files and that's it. Relix shows it once, says "3 discs", and when
  you open it makes the list of its discs (an `.m3u`) in `E:\relix\discs`,
  without touching your games folder, named like disc 1 so your saves stay the
  same. The launch screen says where to change discs (in RetroArch, its menu ›
  *Disc Control*). For PS1 and Dreamcast; a game that already has its `.m3u`
  opens with it, as before.
- **Scanning is the only step:** after scanning a console (*≡ › Library*), Relix
  also finds the covers and screenshots its games are missing and the
  descriptions Wikipedia is sure about, without asking. The row says what it's
  doing, and a notice says what came and what's left to pick by hand. Without
  internet, your games are in and the rest waits for the next scan.
- **Your consoles in your order:** in *≡ › Consoles*, **X** on a console lets you
  move it with ↑ ↓ (**A** saves, **B** leaves it as it was). The home screen, the
  library's tabs and Options follow that order; Favorites and Collections stay
  first. It's saved on the USB drive with the rest of your settings.
- **Remove from Continue playing:** on the home screen, **Y** on a game of the
  row has *Remove from Continue playing*. Its time and the *Recent* order stay,
  and if you play it again it comes back.
- **No more preview videos:** the library panel no longer plays ES-DE's videos,
  even if they're on the USB drive. A video costs Relix more memory and
  smoothness than it can spare as an App; the fan art or screenshot and the logo
  stay. When scraping with ES-DE you can turn videos off (the README says how).
- **Relix as App, the step that matters most:** Dev Home installs Relix as Game,
  and as Game the Xbox closes it every time a game opens. Now the welcome tour
  checks it right after the greeting (✓, or the five steps to change it), and
  as Game it counts as something to fix: the red number on Options and Checkup,
  the first row of Checkup and a notice every time Relix opens, until it's App.
- **A bigger box on the sheet:** the cover takes the room left above the time
  played: a PS1 box goes from 280 to 460 px wide, a SNES one uses the card's
  whole width, and a game you haven't played yet gets the tallest one. It's the
  same image the sheet already loaded, so it costs no memory.
- **Notices stay longer:** the time played after a game stays 6 seconds (it was
  3.5), and each notice when Relix opens 8 (it was 6), so there's time to read
  them from the couch.
- **Big consoles stay light:** the grid only draws the rows you see and a couple
  more, so a console with 1,000 games opens using the same memory as one with 20
  (in the browser, 380 MB less with 1,000). And when the Xbox says Relix is near
  its memory limit, the web view lets go of the images it keeps; the diagnostic
  log says how much it was using before and after.
- **No more number of players:** many games' data gets it wrong (fighting games
  often say 1 player), so Relix no longer shows it in the library panel or the
  sheet, *Y › Filter* drops *2 or more players* (genres stay) and *Find info…*
  no longer writes it to `gamelist.xml`. What ES-DE already saved there stays.

## [1.3.0] - 2026-10-22

- **Game sheet:** click the right stick on a game (or *Y › Game sheet*) for its
  full page: the cover, the whole description (scroll it with ↑ ↓), every detail
  ES-DE or Wikipedia left (developer, publisher, players, rating, file, emulator)
  and the time you've played it, with its last 8 weeks. No video plays there, to
  keep Relix light. The library's button bar shows the stick, and after updating
  Relix says it once (along with the left stick for *Surprise me*).
- **Surprise me:** can't choose what to play? The die at the end of the home
  screen's channels picks a game for you, almost always one you never opened or
  barely played, and shows its sheet. **A** plays it, the left stick picks
  another one (no repeats until it has shown them all) and **B** goes back.
  Inside a console or collection, clicking the left stick picks among its games.
- **Playtime by week:** Relix now keeps the minutes played per day (in
  `data.json`, the last 26 weeks). *≡ › About* shows your last 8 weeks and your
  top 5. The weeks count from this version on.
- **The home screen takes each console's color** at the top left as you move
  through the channels.
- **A count on the Checkup tab** in Options, the same as on the home screen's
  Options tile: what's left to fix.
- **Videos are always muted:** the *Video sound* option is gone. Relix has about
  1 GB of memory as an App, so it now logs how much it uses (when it opens, before
  each game and on each new peak, saying whether a video was playing) to decide
  with data whether the videos stay.
- **A lighter button bar in each console:** it no longer shows LT / RT. They
  still jump from letter to letter, and after updating Relix mentions it once.
- **Fix:** in the library panel, a long description (like Wikipedia's) with time
  played could push "Opens with…" out of the card. The description now takes the
  lines that fit.
- **Fix:** with a background image, a long name (*Castlevania: Symphony of the
  Night*) climbed over the image and was hard to read. It now always starts below
  it.
- **Fix:** opening the game menu (**Y**) from *Continue playing* on the home
  screen moved the whole screen to the left, and it stayed that way after closing
  the menu. The menu now sits against the right edge and the screen stays put.

## [1.2.0] - 2026-10-21

- **Back where you were:** the Xbox closes Relix while you play (it does that to
  apps of the Game type), so coming back used to mean starting from the home
  screen. Now Relix remembers the library and the game you opened, and when it
  opens again after a game it takes you there, with that game focused and the
  time you played. Opened from the home screen, it goes back to the same channel.
- **Relix as App:** the README used to say to set Relix as Game in Dev Home, but
  the Xbox closes a Game while another one plays. As an App it only pauses it, so
  quitting a game takes you straight back. Relix can't change its own type, so
  *≡ › Checkup* now says which one it has and, if it's Game, Relix says so once
  when it opens, with the steps to switch it (Dev Home › View details). The
  emulators stay as Game.

## [1.1.0] - 2026-10-18

- **Game info from Wikipedia:** *Y › Find info…* on a game, or *≡ › Library ›
  Game info* for every game ES-DE didn't scrape. Relix finds each game among its
  console's games on Wikidata and adds its description (from Wikipedia, in Spanish
  or English, with its CC BY-SA credit), year, genre, developer, publisher and
  players to ES-DE's `gamelist.xml`. The sure matches are saved by themselves and
  you pick the rest. Nothing already there is replaced, the original gamelist is
  kept as `gamelist.xml.relix-backup`, and no account or key is needed.
- **Rename files to their standard name:** *Y › Rename file…* on a game, or
  *≡ › Library › File names* to go through every file whose name isn't the
  standard one (the Redump / No-Intro names libretro uses), each with its cover
  so you can tell the right version. You can also type the name. Everything tied
  to the old name moves with it: its other discs, its ES-DE images and
  `gamelist.xml` entry, Relix's thumbnails, the RetroArch saves on the USB drive,
  your collections, playtime and favorites. Nothing is overwritten.
- **English file names on the USB drive:** your data is now in `relix\data.json`,
  with `data.previous.json` and daily backups in `relix\backups\`; the diagnostic
  log is `relix\log.txt` and the thumbnails are in `relix\cache\thumbnails\`. The
  first time 1.1.0 opens a drive used with 1.0.0, it renames `datos.json`,
  `respaldos\`, `registro.txt` and `cache\miniaturas\` by itself, without
  overwriting or deleting anything: your favorites, collections and playtime
  stay, and the thumbnails don't have to be made again.
- **For contributors:** the code comments, tests, guides (`docs/BUILDING.md`,
  `docs/TESTING.md`) and tools are in English, and commits follow Conventional
  Commits. Relix itself still speaks Spanish and English.

## [1.0.0] - 2026-10-18

The first public release of Relix: a launcher for emulators on Xbox Series X|S
in Developer Mode. *La primera versión pública de Relix.*

- **Library:** a channel per console (PS1, PS2, PSP, SNES, N64, GBA, GameCube,
  Wii U, 3DS, Mega Drive, Dreamcast, Xbox 360), Favorites, Collections in ES-DE's
  format, *Continue playing* and hidden games. Scans `E:\roms` once and opens
  instantly afterwards.
- **Covers** from libretro-thumbnails without accounts, with *Pick by hand* when
  a name is ambiguous; ES-DE's covers, fan art, logos and videos when present.
- **Emulators:** a recommended one per console, another per console or per game
  (*Open with…*), and detection of which ones are installed.
- **Find games:** search across consoles, jump by letter, sort (A–Z, recent,
  most played, year) and filter by genre or players.
- **Playtime** per game, and a clear message when a game closes right after
  launching (which BIOS or core to check).
- **Checkup and guides:** USB drive, space, emulators and BIOS files, each problem
  with a step-by-step guide; a welcome tour on first run.
- **Your data on the USB drive** (`relix\datos.json`) with the previous copy and
  daily backups; a diagnostic log in `relix\registro.txt`.
- **English and Spanish**, light and dark themes, a screensaver, and a notice
  when a new version is out.
