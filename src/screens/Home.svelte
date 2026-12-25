<script>
  /**
   * The home screen: a shelf. On its wall, in the color of what has the focus, a
   * console with some of its games standing on the board (or the game of Continue
   * playing: its screenshot, its box and how much you've played it). Below, the
   * consoles, with a bracket that holds the board over the focused one, and
   * Continue playing on a board of its own.
   */
  import { untrack } from 'svelte'
  import { fitBox, standBoxes } from '../lib/core/boxes.js'
  import { mode } from '../lib/core/bridge.js'
  import { gamePlatform, getPlatform } from '../lib/core/platforms.js'
  import { comebackGames, comebackOfTheDay } from '../lib/core/comeback.js'
  import ChannelIcon from '../lib/ui/ChannelIcon.svelte'
  import { RELIX } from '../lib/ui/channels.js'
  import CoverArt from '../lib/ui/CoverArt.svelte'
  import { formatPlaytime, plural, timeAgo } from '../lib/ui/format.js'
  import { t } from '../lib/i18n/i18n.svelte.js'
  import HintBar from '../lib/ui/HintBar.svelte'
  import { usableMedia } from '../lib/ui/activity.svelte.js'
  import { pushHandler } from '../lib/ui/input.js'
  import { collections } from '../lib/ui/collections.svelte.js'
  import { emulators } from '../lib/ui/emulators.svelte.js'
  import { library } from '../lib/ui/library.svelte.js'
  import Logo from '../lib/ui/Logo.svelte'
  import { shelf } from '../lib/ui/shelf.svelte.js'
  import { sound } from '../lib/ui/sound.js'
  import { systemStatus } from '../lib/ui/systemStatus.svelte.js'
  import TopBar from '../lib/ui/TopBar.svelte'

  /**
   * @type {{
   *   focusedId: string | null,
   *   focusGameId?: string,
   *   boot: boolean,
   *   onOpen: (systemId: string) => void,
   *   onLaunch: (game: any) => void,
   *   onFocusChange: (id: string) => void,
   *   onFocusGame: (gameId: string) => void,
   *   onOptions: () => void,
   *   onSearch: () => void,
   *   onMenu: (game: any) => void,
   *   onSurprise: () => void,
   * }}
   *   focusGameId: coming back from a game of Continue playing (its sheet, its cover…): it has the focus
   *   onFocusGame: which one of them has the focus ('' on the consoles)
   *   onSurprise: "Surprise me", among every console (the die; the left stick only works inside a console)
   */
  let { focusedId, focusGameId, boot, onOpen, onLaunch, onFocusChange, onFocusGame, onOptions, onSearch, onMenu, onSurprise } =
    $props()

  // The two round tools, with the color they give the wall
  const OPTIONS = $derived({ id: 'options', name: t('Opciones'), shortName: t('Opciones'), ...RELIX })
  const SURPRISE = $derived({ id: 'surprise', name: t('Sorpréndeme'), shortName: t('Sorpréndeme'), color: '#FF4F87', ink: '#4A0A20' })

  /** @type {'channels'|'recent'} */
  let zone = $state('channels')
  let recentIndex = $state(0)

  const emptyLibrary = $derived(library.all.length === 0)
  // The visible channels and, at the end, the die ("Surprise me") and the Options icon.
  // Without games there's nothing to pick at random, so there's no die
  const tools = $derived(emptyLibrary ? [OPTIONS] : [SURPRISE, OPTIONS])
  const tiles = $derived([...shelf.channels, ...tools])
  const index = $derived.by(() => {
    const found = focusedId ? tiles.findIndex((c) => c.id === focusedId) : -1
    if (found >= 0) return found
    // Without games, Options says the first steps
    if (emptyLibrary) return tiles.length - 1
    // By default, the first console (not Favorites or Collections)
    const firstConsole = shelf.channels.findIndex((c) => c.id !== 'favorites' && c.id !== 'collections')
    return firstConsole >= 0 ? firstConsole : 0
  })
  const channel = $derived(tiles[index])
  const onOptionsTile = $derived(channel.id === 'options')
  const onSurpriseTile = $derived(channel.id === 'surprise')
  const games = $derived(onOptionsTile || onSurpriseTile ? [] : shelf.gamesFor(channel.id))
  /** The games you've never opened, for the die */
  const unplayed = $derived(library.all.filter((g) => !library.playtime[g.id] && !library.lastPlayed[g.id]).length)

  // Continue playing: the last ones and, in the last place, one you gave hours to and
  // haven't touched in a month (core/comeback.js), a different one each day
  const RECENT_PLACES = 4
  const comeback = $derived(
    comebackOfTheDay(
      comebackGames(
        library.all.filter((g) => emulators.forGame(g)),
        { playtime: library.playtime, lastPlayed: library.lastPlayed, now: Date.now(), skip: library.comebackSkipped },
      ),
      Date.now(),
    ),
  )
  const recent = $derived(
    comeback
      ? [...library.recent.filter((g) => g.id !== comeback.id).slice(0, RECENT_PLACES - 1), comeback]
      : library.recent.slice(0, RECENT_PLACES),
  )
  // Coming back from one of them, the focus is still there
  untrack(() => {
    const i = focusGameId ? recent.findIndex((g) => g.id === focusGameId) : -1
    if (i >= 0) ((zone = 'recent'), (recentIndex = i))
  })
  $effect(() => onFocusGame(zone === 'recent' ? (recent[recentIndex]?.id ?? '') : ''))
  // A game taken out of the row (Y): the focus stays on the row, or goes up if it's empty
  $effect(() => {
    const count = recent.length
    untrack(() => {
      if (count === 0) zone = 'channels'
      else if (recentIndex >= count) recentIndex = count - 1
    })
  })

  // ── What's on the wall: the focused console or, in Continue playing, that game ──
  const game = $derived.by(() => (zone === 'recent' ? recent[recentIndex] : undefined))

  /** @typedef {{ icon: string, text: string, alert?: boolean }} Fact */

  /** @type {Fact[]} */
  const facts = $derived.by(() => {
    if (game) {
      const played = library.playtime[game.id]
      const last = library.lastPlayed[game.id]
      return [
        ...(game.id === comeback?.id ? [{ icon: 'refresh', text: t('¿Lo retomas?') }] : []),
        ...(played ? [{ icon: 'time', text: t('{time} de juego', { time: formatPlaytime(played.seconds) }) }] : []),
        ...(played && last
          ? [{ icon: 'play', text: t('{sessions}, la última {when}', { sessions: plural(played.plays, 'partida', 'partidas'), when: timeAgo(last) }) }]
          : []),
      ]
    }
    if (onSurpriseTile) {
      return [
        { icon: 'collections', text: t('Un juego al azar entre tus {games}', { games: plural(library.all.length, 'juego', 'juegos') }) },
        ...(unplayed > 0 ? [{ icon: 'spark', text: t('{n} sin abrir todavía', { n: unplayed }) }] : []),
      ]
    }
    if (onOptionsTile) {
      const consoles = shelf.channels.filter((c) => c.id !== 'favorites' && c.id !== 'collections').length
      const { errors } = systemStatus.summary
      return [
        { icon: 'collections', text: plural(library.all.length, 'juego', 'juegos') },
        { icon: 'gamepad', text: plural(consoles, 'consola', 'consolas') },
        errors > 0
          ? { icon: 'check', text: t('{things} por arreglar en Revisión', { things: plural(errors, 'cosa', 'cosas') }), alert: true }
          : { icon: 'refresh', text: t('Escaneo, emuladores y revisión') },
      ]
    }
    if (channel.id === 'collections') {
      const count = collections.visible.length
      return [
        { icon: 'collections', text: plural(count, 'colección', 'colecciones') },
        { icon: 'gamepad', text: plural(games.length, 'juego', 'juegos') },
      ]
    }
    if (channel.id === 'favorites') {
      const systems = new Set(games.map((g) => g.system)).size
      return [
        { icon: 'favorites', text: plural(games.length, 'juego', 'juegos') },
        { icon: 'gamepad', text: plural(systems, 'consola', 'consolas') },
      ]
    }
    const platform = getPlatform(channel.id)
    if (!platform) return []
    const fresh = games.filter((g) => library.isNew(g)).length
    const played = games.reduce((n, g) => n + (library.playtime[g.id]?.seconds ?? 0), 0)
    return [
      { icon: 'collections', text: plural(games.length, 'juego', 'juegos') },
      ...(fresh > 0 ? [{ icon: 'spark', text: plural(fresh, 'nuevo', 'nuevos') }] : []),
      // Your hours with that console, once there are some
      ...(played >= 60 ? [{ icon: 'time', text: t('{time} de juego', { time: formatPlaytime(played) }) }] : []),
    ]
  })

  /** The label on the board's edge, like in a museum: who made what stands there, and when */
  const label = $derived.by(() => {
    if (game) return gamePlatform(game).name
    if (channel.id === 'collections') return collections.visible.slice(0, 3).map((c) => c.name).join(', ')
    const platform = getPlatform(channel.id)
    return platform ? t('{maker}, {year}', { maker: platform.maker, year: platform.year }) : ''
  })
  /** On the other end of the edge: what it opens with */
  const opensWith = $derived.by(() => {
    const platform = game ? gamePlatform(game) : getPlatform(channel.id)
    if (!platform) return ''
    const emulator = game ? emulators.forGame(game) : emulators.forPlatform(platform)
    return emulator ? t('Se abre con {emulator}', { emulator: emulator.name }) : t('Sin emulador todavía')
  })

  const wall = $derived(
    game
      ? { key: `game:${game.id}`, color: gamePlatform(game).color, ink: gamePlatform(game).ink }
      : { key: channel.id, color: channel.color, ink: channel.ink },
  )

  // ── The boxes standing on the board ──
  const STAND = { width: 860, height: 300, gap: 20 }
  /** Up to five of the console's games */
  const standing = $derived.by(() => {
    const picked = shelf.best(games, 5)
    const sizes = standBoxes(picked.map((g) => gamePlatform(g)), STAND)
    return sizes.map((size, i) => ({ game: picked[i], ...size }))
  })
  /** Places for the games to come: the console's shape, or one of each without any game at all */
  const places = $derived.by(() => {
    if (!emptyLibrary && (games.length > 0 || onOptionsTile || onSurpriseTile)) return []
    const own = getPlatform(channel.id)
    const shapes = own ? [own, own, own] : ['ps2', 'psx', 'psp', 'snes'].map((id) => /** @type {any} */ (getPlatform(id)))
    return standBoxes(shapes, STAND)
  })
  /** Continue playing: the game's screenshot and, in front, its box */
  const shot = $derived(usableMedia(game?.background))
  const gameBox = $derived(game ? standBoxes([gamePlatform(game)], { width: 420, height: 304, gap: 0 })[0] : null)

  // ── The row of consoles. With many, it slides to show the focused one in the
  // center, from one edge of the screen to the other ──
  const SIDE = 112
  const GAP = 44
  const TOOL = 0.86 // the round tools are a bit smaller
  const count = $derived(shelf.channels.length)
  const fitTile = $derived(Math.floor((1696 - (count + tools.length - 1) * GAP) / (count + tools.length * TOOL)))
  const tileSize = $derived(fitTile < 140 ? 148 : Math.min(160, fitTile))
  /** Where a tile starts, and how wide it is @param {number} i */
  const slot = (i) => ({
    x: SIDE + Math.min(i, count) * (tileSize + GAP) + Math.max(0, i - count) * (tileSize * TOOL + GAP),
    w: i < count ? tileSize : tileSize * TOOL,
  })
  const trackWidth = $derived(slot(tiles.length - 1).x + slot(tiles.length - 1).w + SIDE)
  const center = $derived(slot(index).x + slot(index).w / 2)
  const offset = $derived(Math.round(Math.max(0, Math.min(center - 960, trackWidth - 1920))))

  /** @param {number} i */
  function focusChannel(i) {
    if (i === index || i < 0 || i >= tiles.length) return
    onFocusChange(tiles[i].id)
    sound.move()
  }

  function open() {
    sound.select()
    if (onOptionsTile) onOptions()
    else if (onSurpriseTile) onSurprise()
    else onOpen(channel.id)
  }

  $effect(() =>
    pushHandler((action) => {
      if (zone === 'channels') {
        if (action === 'left') focusChannel(index - 1)
        else if (action === 'right') focusChannel(index + 1)
        else if (action === 'down' && recent.length > 0) {
          zone = 'recent'
          recentIndex = Math.min(recentIndex, recent.length - 1)
          sound.move()
        } else if (action === 'a') open()
        else if (action === 'start') (sound.select(), onOptions())
        else if (action === 'view') (sound.select(), onSearch())
      } else {
        if (action === 'left' && recentIndex > 0) (recentIndex--, sound.move())
        else if (action === 'right' && recentIndex < recent.length - 1) (recentIndex++, sound.move())
        else if (action === 'up' || action === 'b') ((zone = 'channels'), sound.move())
        else if (action === 'a') onLaunch(recent[recentIndex])
        else if (action === 'y') (sound.select(), onMenu(recent[recentIndex]))
        else if (action === 'view') (sound.select(), onSearch())
        else if (action === 'start') (sound.select(), onOptions())
      }
    }),
  )
</script>

<section class="wall hero" style:--c={wall.color} style:--c-ink={wall.ink} aria-live="polite">
  <TopBar back={false} {boot}>
    {#if mode === 'browser'}
      <p class="kbd-help">
        {t(
          'Sin control: flechas, Enter elige, Esc vuelve, X favorito, Y menú del juego, F ficha, R sorpréndeme, Q/E cambian de consola, Z/C saltan de letra, V busca, M abre Opciones. También sirve el mouse.',
        )}
      </p>
    {/if}
  </TopBar>

  {#key wall.key}
    <div class="about" class:wide={Boolean(game) || onOptionsTile || onSurpriseTile}>
      {#if emptyLibrary}
        <h1 class="long">{t('Aún no hay juegos')}</h1>
        <p class="first-steps">
          {t('Copia tus juegos a')} <code>{library.romRoot}\{t('<consola>')}</code>
          {t('en el USB, por ejemplo')}
          <code>{library.romFolderPath('ps2')}</code>{t(', y escanéalos desde Opciones.')}
        </p>
      {:else}
        <h1 class:long={!game && channel.name.length > 14} class:game={Boolean(game)} class:small={(game?.name.length ?? 0) > 22}>
          {game ? game.name : channel.name}
        </h1>
        <ul class="facts">
          {#each facts as fact (fact.text)}
            <li class:alert={fact.alert}><ChannelIcon id={fact.icon} size={32} />{fact.text}</li>
          {/each}
        </ul>
      {/if}
    </div>

    <div class="stand">
      {#if game && gameBox}
        {#if shot}<div class="frame" style:--i="1"><img src={shot} alt="" decoding="async" /></div>{/if}
        <div class="box front" class:alone={!shot} style:--i="0">
          <CoverArt {game} platform={gamePlatform(game)} width={gameBox.w} height={gameBox.h} thumb />
        </div>
      {:else if onSurpriseTile}
        <!-- three boxes in plain wrapping: which one will it be? -->
        {#each [0, 1, 2] as i (i)}
          <div class="box mystery" class:lean={i === 0} style:--i={i}>?</div>
        {/each}
      {:else if onOptionsTile && !emptyLibrary}
        <!-- what Options is about: Relix itself, one more relic on the shelf -->
        <div class="box gem" style:--i="0"><Logo size={250} wordmark={false} /></div>
      {:else if places.length > 0}
        {#each places as place, i (i)}
          <div class="box place" style:--i={i} style:width="{place.w}px" style:height="{place.h}px"></div>
        {/each}
      {:else}
        {#each standing as box, i (box.game.id)}
          <div class="box" class:lean={i === 0 && standing.length > 2} style:--i={i} style:--h="{box.h}px">
            <CoverArt game={box.game} platform={gamePlatform(box.game)} width={box.w} height={box.h} thumb />
          </div>
        {/each}
      {/if}
    </div>
  {/key}

  <div class="board"><span>{label}</span><span>{opensWith}</span></div>
  <!-- the bracket under the board: it slides to the console the wall is about -->
  <span class="bracket" class:off={zone !== 'channels'} style:transform="translateX({center - offset - 46}px)" aria-hidden="true"></span>
</section>

<section class="shelf" class:dimmed={zone !== 'channels'}>
  <div class="track" style:transform="translateX({-offset}px)">
    {#each tiles as tile, i (tile.id)}
      {@const focused = zone === 'channels' && i === index}
      {@const tool = i >= count}
      <button
        class="channel"
        class:focused
        class:boot
        style:left="{slot(i).x}px"
        style:width="{slot(i).w}px"
        style:--tint={tile.color}
        style:--delay="{i * 60}ms"
        onmouseenter={() => ((zone = 'channels'), focusChannel(i))}
        onclick={() => (zone === 'channels' && i === index ? open() : ((zone = 'channels'), focusChannel(i)))}
      >
        <span
          class="tile focus-ring"
          class:focused
          class:round={tool}
          class:dice={tile.id === 'surprise'}
          style:background={tool ? undefined : tile.color}
          style:height="{slot(i).w}px"
        >
          <ChannelIcon
            id={tile.id === 'surprise' ? 'dice' : tile.id}
            color={tool ? 'currentColor' : tile.ink}
            size={Math.round(tileSize * (tool ? 0.44 : 0.48))}
          />
        </span>
        {#if tile.id === 'options' && systemStatus.summary.errors > 0}
          <!-- something to fix: it shows in Options › Checkup -->
          <span class="alert-count" aria-label={plural(systemStatus.summary.errors, 'cosa por arreglar', 'cosas por arreglar')}>
            {systemStatus.summary.errors}
          </span>
        {/if}
        <span class="label">{tile.shortName}</span>
      </button>
    {/each}
  </div>
</section>

{#if recent.length > 0}
  <section class="recent">
    <h2>{t('Seguir jugando')}</h2>
    <div class="recent-row">
      {#each recent as item, i (item.id)}
        {@const platform = gamePlatform(item)}
        {@const played = library.playtime[item.id]}
        {@const focused = zone === 'recent' && i === recentIndex}
        {@const size = fitBox(platform.coverAspect, 112, 104)}
        <button
          class="recent-item"
          class:focused
          style:--tint={platform.color}
          onmouseenter={() => ((zone = 'recent'), (recentIndex = i))}
          onclick={() => onLaunch(item)}
        >
          <span class="recent-box focus-ring" class:focused>
            <CoverArt game={item} {platform} width={size.w} height={size.h} showTitle={false} thumb />
          </span>
          <span class="recent-text">
            <strong>{item.name}</strong>
            <span
              >{item.id === comeback?.id
                ? // whole hours (it has 2 or more): the line stays short
                  t('¿Lo retomas? {time}', { time: formatPlaytime(Math.floor((played?.seconds ?? 0) / 3600) * 3600) })
                : played
                  ? t('{time} en {console}', { time: formatPlaytime(played.seconds), console: platform.shortName })
                  : platform.shortName}</span
            >
          </span>
        </button>
      {/each}
    </div>
    <div class="low-board"></div>
  </section>
{/if}

<HintBar
  hints={zone === 'channels'
    ? [
        { button: 'a', label: onSurpriseTile ? t('Elegir uno') : t('Abrir') },
        { button: 'view', label: t('Buscar') },
        { button: 'start', label: t('Opciones') },
      ]
    : [
        { button: 'a', label: t('Jugar') },
        { button: 'y', label: t('Menú') },
        { button: 'b', label: t('Volver') },
      ]}
/>

<style>
  /* ── The wall and its board ────────────── */
  .hero {
    position: absolute;
    inset: 0 0 auto;
    height: 452px;
  }
  /* the logo and the clock are on the wall: in its ink */
  .hero > :global(.top) {
    --ink-soft: var(--wall-soft);
  }
  .hero > :global(.top .clock) {
    color: var(--wall-ink);
  }
  .kbd-help {
    width: 880px;
    margin: 0 0 0 -230px;
    padding: 8px 24px;
    border-radius: 24px;
    background: rgb(var(--glass) / 0.8);
    font-size: 20px;
    line-height: 1.35;
    color: var(--ink-soft);
    text-align: center;
  }
  .board {
    position: absolute;
    left: 0;
    right: 0;
    top: 452px;
    height: 38px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 2px 112px 0;
    background: var(--board);
    border-top: 4px solid var(--board-edge);
    color: #ffffff;
    font-weight: 700;
    font-size: 22px;
    line-height: 1;
    transition:
      background-color 420ms ease,
      border-color 420ms ease;
  }
  /* what the board casts on the wall under it */
  .board::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 100%;
    height: 26px;
    background: linear-gradient(rgb(var(--shadow) / 0.16), transparent);
    pointer-events: none;
  }
  .bracket {
    position: absolute;
    left: 0;
    top: 490px;
    width: 92px;
    height: 24px;
    background: var(--board);
    clip-path: polygon(0 0, 100% 0, 62% 82%, 56% 100%, 44% 100%, 38% 82%);
    transition:
      transform 320ms var(--spring),
      opacity 160ms ease,
      background-color 420ms ease;
  }
  .bracket.off {
    opacity: 0;
  }

  .about {
    position: absolute;
    left: 112px;
    bottom: 36px;
    width: 860px;
    animation: name-in 300ms var(--spring) both;
  }
  .about.wide {
    width: 1020px;
  }
  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 118px;
    line-height: 0.95;
    letter-spacing: -0.03em;
  }
  /* "PlayStation Portable", "Game Boy Advance": on one line, without touching the boxes */
  h1.long {
    font-size: 84px;
  }
  h1.game {
    font-size: 84px;
    text-wrap: balance;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    padding-bottom: 6px;
  }
  h1.game.small {
    font-size: 60px;
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 38px;
    list-style: none;
    margin: 22px 0 0;
    padding: 0;
  }
  .facts li {
    display: flex;
    align-items: center;
    gap: 12px;
    font-weight: 700;
    font-size: 28px;
    line-height: 1.2;
  }
  .facts li.alert {
    padding: 4px 18px 4px 12px;
    margin: -4px 0;
    border-radius: 999px;
    background: var(--cloud);
    color: var(--ink);
  }
  .first-steps {
    max-width: 780px;
    margin: 20px 0 0;
    font-size: 28px;
    line-height: 1.6;
    font-weight: 600;
  }
  .first-steps code {
    font-family: var(--font-body);
    font-weight: 700;
    color: var(--ink);
    background: var(--cloud);
    padding: 2px 12px;
    border-radius: 10px;
  }

  /* what stands on the board, against the right */
  .stand {
    position: absolute;
    right: 112px;
    bottom: 0;
    display: flex;
    align-items: flex-end;
    gap: 20px;
  }
  .box {
    flex: none;
    transform-origin: 50% 100%;
    border-radius: 10px;
    box-shadow: 10px 0 18px -10px rgb(0 0 0 / 0.35);
    animation: drop 340ms calc(var(--i) * 38ms) var(--spring) both;
  }
  /* the first one leans on the others, like the last book on a shelf */
  .box.lean {
    transform-origin: 100% 100%;
    margin-right: 6px;
    animation-name: drop-leaning;
    rotate: 5deg;
  }
  .box.mystery {
    display: grid;
    place-items: center;
    width: 213px;
    height: 300px;
    padding-top: 16px;
    background: var(--cloud);
    color: var(--pop);
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 130px;
    line-height: 1;
  }
  .box.gem {
    margin: 0 90px -34px 0;
    box-shadow: none;
  }
  .box.place {
    border: 4px dashed color-mix(in oklab, var(--wall-ink) 45%, transparent);
    border-bottom: 0;
    border-radius: 12px 12px 0 0;
    box-shadow: none;
  }
  .frame {
    order: 2;
    margin-left: -76px;
    width: 440px;
    height: 292px;
    padding: 12px;
    border-radius: 14px 14px 0 0;
    background: var(--cloud);
    animation: drop 340ms 60ms var(--spring) both;
  }
  .frame img {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 6px 6px 0 0;
    object-fit: cover;
  }
  .box.front {
    order: 1;
    z-index: 1;
  }

  /* ── The consoles ──────────────────────── */
  .shelf {
    position: absolute;
    left: 0;
    right: 0;
    top: 540px;
    height: 210px;
    transition: opacity 200ms ease;
  }
  .shelf.dimmed {
    opacity: 0.55;
  }
  .track {
    position: absolute;
    inset: 0;
    transition: transform 320ms var(--spring);
  }
  .channel {
    position: absolute;
    top: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    transition: transform 260ms var(--spring);
  }
  .channel.focused {
    transform: translateY(6px) scale(1.1);
  }
  .tile {
    display: grid;
    place-items: center;
    width: 100%;
    border-radius: 30%;
    box-shadow: inset 0 -9px 0 rgb(0 0 0 / 0.1);
  }
  /* the button already scales; the tile only adds the ring */
  .tile.focus-ring.focused {
    transform: none;
    box-shadow:
      inset 0 -9px 0 rgb(0 0 0 / 0.1),
      0 0 0 6px var(--ring-gap),
      0 0 0 13px var(--pop),
      0 26px 34px -14px color-mix(in oklab, var(--tint) 75%, transparent);
  }
  /* the die and Options: round, so they read as tools and not as consoles */
  .tile.round {
    margin: 10px 0;
    border-radius: 50%;
    background: var(--cloud);
  }
  .tile.dice {
    background: var(--pop);
    color: var(--on-color);
  }
  .label {
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 26px;
    line-height: 1.1;
    white-space: nowrap;
    transition: transform 260ms var(--spring);
  }
  /* the ring takes some of the room under the tile */
  .channel.focused .label {
    transform: translateY(8px);
  }
  /* things to fix (Options › Checkup), on the icon's edge */
  .alert-count {
    position: absolute;
    top: 4px;
    right: -8px;
    display: grid;
    place-items: center;
    min-width: 44px;
    height: 44px;
    padding: 3px 9px 0;
    border-radius: 999px;
    border: 4px solid var(--sky);
    background: var(--bad);
    color: #ffffff;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 23px;
    line-height: 1;
  }
  .channel.boot {
    animation: rise 480ms calc(200ms + var(--delay)) var(--spring) both;
  }

  /* ── Continue playing, on its own board ── */
  .recent {
    position: absolute;
    left: 112px;
    right: 112px;
    top: 768px;
  }
  .recent h2 {
    margin: 0 0 24px;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 28px;
    line-height: 1.1;
    color: var(--ink-soft);
  }
  .recent-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 36px;
    height: 112px;
  }
  .recent-item {
    display: flex;
    align-items: flex-end;
    gap: 20px;
    min-width: 0;
    text-align: left;
  }
  .recent-box {
    flex: none;
    border-radius: 7px;
  }
  .recent-box.focus-ring.focused {
    transform: translateY(-9px) scale(1.04);
  }
  .recent-text {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    min-width: 0;
    height: 104px;
  }
  /* the name on up to two lines */
  .recent-text strong {
    font-weight: 700;
    font-size: 26px;
    line-height: 1.15;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .recent-text span {
    font-size: 23px;
    color: var(--ink-soft);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .low-board {
    height: 12px;
    margin: 0 -112px;
    background: var(--sky-deep);
    border-top: 3px solid var(--cloud);
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(50px);
    }
  }
  @keyframes name-in {
    from {
      opacity: 0;
      transform: translateX(-20px);
    }
  }
  /* the boxes are put on the board: they come down and settle */
  @keyframes drop {
    from {
      opacity: 0;
      transform: translateY(-34px);
    }
  }
  @keyframes drop-leaning {
    from {
      opacity: 0;
      transform: translateY(-34px) rotate(-5deg);
    }
  }
</style>
