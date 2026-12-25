<script>
  /**
   * A console's games (or Favorites, or a collection) on their shelves. On the left,
   * a wall in the console's color with the focused game on its board and what's known
   * about it. On the right, the shelves: every box whole, with its console's shape,
   * all the same size (with several consoles together, each in a tile with its
   * console's band). The boards go on when there are no more games: there's room.
   */
  import { untrack } from 'svelte'
  import { shelfGrid } from '../lib/core/boxes.js'
  import { applyFilter, filterLabel } from '../lib/core/filters.js'
  import { gamePlatform, getPlatform } from '../lib/core/platforms.js'
  import { gridWindow, jumpsTooFar } from '../lib/core/gridWindow.js'
  import { discCount } from '../lib/core/discs.js'
  import { jumpIndex, sectionOf, SORT_NAMES, sortGames } from '../lib/core/sorting.js'
  import { activeFilters } from '../lib/ui/filters.svelte.js'
  import { isCollectionId } from '../lib/ui/channels.js'
  import ChannelIcon from '../lib/ui/ChannelIcon.svelte'
  import { emulators } from '../lib/ui/emulators.svelte.js'
  import { formatPlaytime, plural, timeAgo } from '../lib/ui/format.js'
  import { i18n, listJoin, t } from '../lib/i18n/i18n.svelte.js'
  import { shelf } from '../lib/ui/shelf.svelte.js'
  import CoverArt from '../lib/ui/CoverArt.svelte'
  import GameDisplay from '../lib/ui/GameDisplay.svelte'
  import HintBar from '../lib/ui/HintBar.svelte'
  import PadButton from '../lib/ui/PadButton.svelte'
  import { dispatch, pushHandler } from '../lib/ui/input.js'
  import { library } from '../lib/ui/library.svelte.js'
  import { settings } from '../lib/ui/settings.svelte.js'
  import { sound } from '../lib/ui/sound.js'
  import TopBar from '../lib/ui/TopBar.svelte'

  /**
   * @type {{
   *   systemId: string,
   *   onBack: () => void,
   *   onSwitch: (systemId: string) => void,
   *   onLaunch: (game: any) => void,
   *   onOptions: () => void,
   *   onMenu: (game: any, sortOptions: import('../lib/core/sorting.js').SortOrder[], filterChannel: string) => void,
   *   onSearch: () => void,
   *   onGuide: (systemId: string) => void,
   *   onSheet: (game: any) => void,
   *   onSurprise: (games: any[]) => void,
   *   onFocusGame: (gameId: string) => void,
   *   focusGameId?: string,
   * }}
   *   onFocusGame: which game has the focus, so whoever opens something on top can come back to it
   *   focusGameId: the game focused on opening (you're back from its menu, or from playing it and the Xbox had closed Relix)
   */
  let { systemId, onBack, onSwitch, onLaunch, onOptions, onMenu, onSearch, onGuide, onSheet, onSurprise, onFocusGame, focusGameId } = $props()

  /** A console without games: Y opens its guide (doesn't apply to Favorites or Collections) */
  const guideable = $derived(Boolean(getPlatform(systemId)))

  // The shelves: from the top, air for the focused box and its ring, the box and the board
  const SHELF_WIDTH = 996
  const AIR = 46
  const BOARD = 12
  /** The height the shelves are seen through */
  const VIEW = 844

  let index = $state(0)

  // Tabs: the visible channels or, inside a collection, the collections
  const tabs = $derived(shelf.tabsFor(systemId))

  // Tabs that slide: the active one stays in the center, without going past the ends
  /** @type {HTMLElement | undefined} */
  let tabWindow = $state()
  /** @type {HTMLElement | undefined} */
  let tabStrip = $state()
  let tabOffset = $state(0)
  let tabsOverflow = $state(false)
  /** How much is hidden past the right edge (0: the last tab is in view) */
  let tabsAfter = $state(0)
  $effect(() => {
    systemId
    tabs
    const active = /** @type {HTMLElement | null | undefined} */ (tabStrip?.querySelector('.tab.active'))
    if (!tabWindow || !tabStrip || !active) return
    const view = tabWindow.clientWidth
    const full = tabStrip.scrollWidth
    tabsOverflow = full > view + 1
    const center = active.offsetLeft + active.offsetWidth / 2
    tabOffset = tabsOverflow ? Math.round(Math.max(0, Math.min(center - view / 2, full - view))) : 0
    tabsAfter = Math.max(0, full - view - tabOffset)
  })
  const channelIndex = $derived(tabs.findIndex((c) => c.id === systemId))
  const channel = $derived(shelf.channelFor(systemId))
  const inCollection = $derived(isCollectionId(systemId))
  /** The open channel's console (null for Favorites and the collections) */
  const channelPlatform = $derived(getPlatform(systemId))

  const grid = $derived(shelfGrid(channelPlatform?.coverAspect ?? null, SHELF_WIDTH))
  const pitch = $derived(AIR + grid.h + BOARD)
  /** Shelves seen whole; the next one shows partly */
  const fullRows = $derived(Math.max(1, Math.floor(VIEW / pitch)))

  // Order: "Most played" only if you've played some; "Year", if any game has a year (from ES-DE)
  const unsorted = $derived(shelf.gamesFor(systemId))
  const sortOptions = $derived(
    /** @type {import('../lib/core/sorting.js').SortOrder[]} */ ([
      'az',
      'recent',
      ...(unsorted.some((g) => library.playtime[g.id]) ? ['played'] : []),
      ...(unsorted.some((g) => g.year) ? ['year'] : []),
    ]),
  )
  const order = $derived(sortOptions.includes(settings.sortOrder) ? settings.sortOrder : 'az')
  // This channel's filter (Y › Filter). If it no longer leaves any game, it's ignored
  const filter = $derived(activeFilters.get(systemId) ?? null)
  const filtered = $derived.by(() => {
    const list = applyFilter(unsorted, filter)
    return list.length > 0 ? list : unsorted
  })
  const filterOn = $derived(Boolean(filter) && filtered !== unsorted)
  const games = $derived(sortGames(filtered, order, library.lastPlayed, library.playtime))

  const game = $derived(games[Math.min(index, games.length - 1)])
  const platform = $derived(game ? gamePlatform(game) : null)
  const favorite = $derived(game ? library.isFavorite(game) : false)
  /** What the focused game opens with (null: the console has no emulator yet) */
  const emulator = $derived(game ? emulators.forGame(game) : null)
  /** The focused game's time played (if you've played it) */
  const played = $derived(game ? library.playtime[game.id] : undefined)

  // The focused game's section: the letter in A–Z, the year in "Year"
  const section = $derived(game ? (sectionOf(game, order) ?? '•') : '')

  // The letters with games, to jump with LT / RT (down the right side, if the list is long)
  const RAIL_FROM = 20
  const letters = $derived(
    order === 'az' && games.length >= RAIL_FROM ? [...new Set(games.map((g) => sectionOf(g, 'az') ?? '#'))] : [],
  )
  const rail = $derived(letters.length > 4)

  // The description takes the lines left on the wall: five, or fewer if the name and the
  // rest take more room (Wikipedia's are long)
  /** @type {HTMLElement | undefined} */
  let detailEl = $state()
  $effect(() => {
    game?.id
    facts
    played
    i18n.current
    const panel = detailEl
    const desc = /** @type {HTMLElement | null | undefined} */ (panel?.querySelector('.desc'))
    const last = /** @type {HTMLElement | null | undefined} */ (panel?.lastElementChild)
    if (!panel || !desc || !last) return
    const bottom = panel.clientHeight - parseFloat(getComputedStyle(panel).paddingBottom)
    for (let lines = 5; lines >= 1; lines--) {
      desc.style.setProperty('-webkit-line-clamp', String(lines))
      desc.style.setProperty('line-clamp', String(lines))
      if (last.offsetTop + last.offsetHeight <= bottom + 1) break
    }
  })

  // If the list changes (another order, a hidden game...), the focus stays on the same game
  let focusedGameId = ''
  $effect(() => {
    focusedGameId = game?.id ?? ''
    onFocusGame(focusedGameId)
  })
  $effect(() => {
    const list = games
    untrack(() => {
      const i = list.findIndex((g) => g.id === focusedGameId)
      if (i >= 0) index = i
      else if (index >= list.length) index = Math.max(0, list.length - 1)
    })
  })

  // The grid's scroll: keeps the focused row visible
  const row = $derived(Math.floor(index / grid.columns))
  let scrollRow = $state(0)
  /** The last move went too far to slide (a jump by letter): it goes straight there */
  let farJump = $state(false)
  $effect(() => {
    const next = row < scrollRow ? row : row > scrollRow + fullRows - 1 ? row - fullRows + 1 : scrollRow
    if (next === scrollRow) return
    farJump = jumpsTooFar(scrollRow, next)
    scrollRow = next
  })
  // Only the visible rows and a couple more are drawn (core/gridWindow.js): the
  // memory stays the same with 20 games or with 1,000
  const drawn = $derived(gridWindow(games.length, scrollRow, { columns: grid.columns, rows: Math.ceil(VIEW / pitch) }))

  // When the console changes, back to the first game (on opening, the one you were coming back from)
  let pendingFocus = untrack(() => focusGameId ?? '')
  $effect(() => {
    systemId
    untrack(() => {
      const wanted = pendingFocus ? games.findIndex((g) => g.id === pendingFocus) : -1
      pendingFocus = ''
      index = Math.max(0, wanted)
      // another console: its grid shows up in place, without sliding from the old one's row
      farJump = true
      scrollRow = 0
      focusedGameId = wanted >= 0 ? games[wanted].id : ''
    })
  })

  // The big letter when jumping with LT / RT
  let bubble = $state('')
  /** Changes on every jump so the animation starts again */
  let bubbleId = $state(0)
  /** @type {ReturnType<typeof setTimeout>} */
  let bubbleTimer

  /** @param {1|-1} direction */
  function jump(direction) {
    const next = jumpIndex(games, index, direction, order, grid.columns * 3)
    if (next === index) return sound.error()
    index = next
    sound.move()
    bubble = sectionOf(games[next], order) ?? `${next + 1}`
    bubbleId++
    clearTimeout(bubbleTimer)
    bubbleTimer = setTimeout(() => (bubble = ''), 650)
  }

  /** The label on the board's edge, like in a museum: when it's from and who made it */
  const label = $derived(game ? [game.year, game.developer].filter(Boolean).join(', ') || (platform?.name ?? '') : '')
  /** Under the name: what kind of game it is and its discs */
  const facts = $derived(
    game ? [game.genre, discCount(game) > 0 && plural(discCount(game), 'disco', 'discos')].filter(Boolean).join(', ') : '',
  )

  /** @param {number} next */
  function move(next) {
    if (next < 0 || next >= games.length || next === index) return
    index = next
    sound.move()
  }

  /** ['chd', 'iso', 'cso'] -> ".chd, .iso o .cso" (".chd, .iso, or .cso") */
  function formatList(/** @type {string[]} */ extensions) {
    return listJoin(
      extensions.map((e) => `.${e}`),
      'disjunction',
    )
  }

  /** @param {number} delta */
  function switchChannel(delta) {
    const next = channelIndex + delta
    if (next < 0 || next >= tabs.length) return
    sound.move()
    onSwitch(tabs[next].id)
  }

  $effect(() =>
    pushHandler((action) => {
      const { columns } = grid
      const col = index % columns
      if (action === 'left' && col > 0) move(index - 1)
      else if (action === 'right' && col < columns - 1) move(index + 1)
      else if (action === 'up') move(index - columns)
      else if (action === 'down') move(Math.min(index + columns, games.length - 1))
      else if (action === 'lb') switchChannel(-1)
      else if (action === 'rb') switchChannel(1)
      else if (action === 'lt' && game) jump(-1)
      else if (action === 'rt' && game) jump(1)
      else if (action === 'b') (sound.back(), onBack())
      else if (action === 'x' && game) (library.toggleFavorite(game), sound.favorite())
      else if (action === 'y' && game) (sound.select(), onMenu(game, sortOptions, systemId))
      else if (action === 'y' && guideable) (sound.select(), onGuide(systemId))
      else if (action === 'a' && game) onLaunch(game)
      else if (action === 'rs' && game) (sound.select(), onSheet(game))
      else if (action === 'ls' && game) (sound.select(), onSurprise(games))
      else if (action === 'view') (sound.select(), onSearch())
      else if (action === 'start') (sound.select(), onOptions())
    }),
  )
</script>

<TopBar>
  <nav class="tabs" aria-label={inCollection ? t('Colecciones') : t('Consolas')}>
    <button class="bumper" onclick={() => dispatch('lb')} aria-label={t('Anterior')}>
      <PadButton name="lb" size={30} />
    </button>
    <!-- With many consoles, the tabs slide to show the active one -->
    <div class="tab-window" class:before={tabOffset > 0} class:after={tabsAfter > 0} bind:this={tabWindow}>
      <div class="tab-strip" bind:this={tabStrip} style:transform="translateX({-tabOffset}px)">
        {#each tabs as ch (ch.id)}
          <button
            class="tab"
            class:active={ch.id === systemId}
            style:--c={ch.color}
            style:--ink-c={ch.ink}
            onclick={() => ch.id !== systemId && (sound.move(), onSwitch(ch.id))}
          >
            {ch.shortName}
          </button>
        {/each}
      </div>
    </div>
    <button class="bumper" onclick={() => dispatch('rb')} aria-label={t('Siguiente')}>
      <PadButton name="rb" size={30} />
    </button>
  </nav>
</TopBar>

<section class="wall column" style:--c={channel.color} style:--c-ink={channel.ink}>
  {#if game && platform}
    {#key game.id}
      <div class="stand"><GameDisplay {game} {favorite} /></div>
      <div class="board"><span>{label}</span></div>
      <div class="detail" bind:this={detailEl}>
        <h1 class:long={game.name.length > 20} class:longer={game.name.length > 44}>{game.name}</h1>
        {#if facts}<p class="facts">{facts}</p>{/if}
        {#if played}
          <p class="played">
            <ChannelIcon id="time" size={28} />
            {t('{time} en {sessions}', {
              time: formatPlaytime(played.seconds),
              sessions: plural(played.plays, 'partida', 'partidas'),
            })}{#if library.lastPlayed[game.id]}, {t('la última {when}', { when: timeAgo(library.lastPlayed[game.id]) })}{/if}
          </p>
        {/if}
        {#if emulator}
          {#if game.description}
            <p class="desc">{game.description}</p>
          {:else}
            <!-- Without ES-DE data: the file name says which version it is -->
            <p class="file">{game.path.split('/').pop()}</p>
          {/if}
          <p class="via">
            {t('Se abre con {emulator}', { emulator: emulator.name })}
            {#if emulators.hasOwn(game)}<span class="own">{t('solo este juego')}</span>{/if}
            {#if emulators.isInstalled(emulator) === false}<span class="missing">{t('no instalado')}</span>{/if}
          </p>
        {:else}
          <p class="note">{platform.noEmulatorNote ? t(platform.noEmulatorNote) : ''}</p>
        {/if}
      </div>
    {/key}
    <p class="position" aria-live="polite">
      <span>{t('Juego {n} de {total}', { n: Math.min(index, games.length - 1) + 1, total: games.length })}</span>
      <span class="order">
        <ChannelIcon id="sort" size={26} />{t(SORT_NAMES[order])}{#if order === 'year'}: {section}{/if}
      </span>
      {#if filterOn && filter}<span class="order"><ChannelIcon id="filter" size={26} />{filterLabel(filter)}</span>{/if}
    </p>
  {:else}
    <div class="stand empty-stand">
      <span class="console-tile"><ChannelIcon id={inCollection ? 'collections' : systemId} color="currentColor" size={110} /></span>
    </div>
    <div class="board"><span></span></div>
    <div class="detail empty">
      <h1 class="long">
        {systemId === 'favorites'
          ? t('Aún no tienes favoritos')
          : inCollection
            ? t('Esta colección quedó vacía')
            : t('No hay juegos de {console}', { console: channel.name })}
      </h1>
      {#if systemId === 'favorites'}
        <p>
          {t('En cualquier consola, pon el foco en un juego y presiona')} <PadButton name="x" size={30} />
          {t('para guardarlo aquí.')}
        </p>
      {:else if inCollection}
        <p>{t('Agrega juegos desde el menú del juego:')} <PadButton name="y" size={30} /> › {t('Colecciones')}.</p>
      {:else}
        <p>
          {t('Copia tus juegos a')} <code>{library.romFolderPath(channel.id)}</code>
          {t('y escanéala en')}
          <strong>{t('≡ › Biblioteca')}</strong>.
          {t('Formatos: {formats}.', { formats: formatList(channelPlatform?.extensions ?? []) })}
        </p>
        <p>
          {t('¿Primera vez con {console}?', { console: channel.shortName })} <PadButton name="y" size={28} />
          {t('abre la guía: qué emulador instalar, qué archivos pide y dónde van tus juegos.')}
        </p>
      {/if}
    </div>
  {/if}
</section>

<section class="grid-window" class:scrolled={scrollRow > 0} style:--c={channel.color} style:height="{VIEW}px">
  <div
    class="grid"
    class:instant={farJump}
    style:grid-template-columns="repeat({grid.columns}, {grid.w}px)"
    style:column-gap="{grid.gap}px"
    style:row-gap="{AIR + BOARD}px"
    style:transform="translateY({-scrollRow * pitch}px)"
    style:padding-top="{drawn.firstRow * pitch + AIR}px"
    style:min-height="{(scrollRow + 1) * pitch + VIEW}px"
    style:--box-h="{grid.h}px"
    style:--pitch="{pitch}px"
  >
    {#each games.slice(drawn.start, drawn.end) as g, k (g.id)}
      {@const i = drawn.start + k}
      {@const p = gamePlatform(g)}
      <button
        class="cell focus-ring"
        class:focused={i === index}
        style:--tint={p.color}
        style:height="{grid.h}px"
        onmouseenter={() => move(i)}
        onclick={() => (i === index ? onLaunch(g) : move(i))}
      >
        <CoverArt game={g} platform={p} width={grid.w} height={grid.tile ? grid.h : undefined} tile={grid.tile} thumb />
        {#if library.isFavorite(g)}<span class="mini-heart" aria-label={t('Favorito')}>♥</span>{/if}
        {#if library.isNew(g)}<span class="new-tag">{t('Nuevo')}</span>{/if}
      </button>
    {:else}
      <!-- the places for the games to come -->
      {#each { length: grid.columns } as _, i (i)}
        <span class="place" style:height="{grid.h}px"></span>
      {/each}
    {/each}
  </div>
</section>

{#if rail}
  <!-- the letters with games: LT and RT go from one to the next -->
  <div class="rail" aria-hidden="true">
    <PadButton name="lt" size={26} />
    <ol>
      {#each letters as letter (letter)}<li class:now={letter === section}>{letter}</li>{/each}
    </ol>
    <PadButton name="rt" size={26} />
  </div>
{/if}

{#if bubble}
  {#key bubbleId}
    <div class="bubble" aria-hidden="true">{bubble}</div>
  {/key}
{/if}

<HintBar
  hints={games.length > 0
    ? [
        { button: 'a', label: emulator ? t('Jugar') : t('No disponible') },
        { button: 'y', label: t('Menú') },
        { button: 'rs', label: t('Ficha') },
        { button: 'x', label: t('Favorito') },
        { button: 'view', label: t('Buscar') },
        { button: 'b', label: t('Volver') },
      ]
    : [
        ...(guideable ? [{ button: /** @type {const} */ ('y'), label: t('Ver guía') }] : []),
        { button: 'view', label: t('Buscar') },
        { button: 'b', label: t('Volver') },
      ]}
/>

<style>
  /* ── Tabs ──────────────────────────────── */
  .tabs {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 60px;
    max-width: 100%;
    padding: 0 6px;
    border-radius: 999px;
    background: var(--cloud);
  }
  .bumper {
    flex: none;
    padding: 0 8px;
  }
  .tab-window {
    min-width: 0;
    overflow: hidden;
  }
  .tab-window.before {
    mask-image: linear-gradient(to right, transparent, #000 70px);
  }
  .tab-window.after {
    mask-image: linear-gradient(to left, transparent, #000 70px);
  }
  .tab-window.before.after {
    mask-image: linear-gradient(to right, transparent, #000 70px, #000 calc(100% - 70px), transparent);
  }
  .tab-strip {
    display: flex;
    gap: 6px;
    width: max-content;
    transition: transform 320ms var(--spring);
  }
  .tab {
    flex: none;
    white-space: nowrap;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 26px;
    line-height: 1.25;
    padding: 9px 22px 6px;
    border-radius: 999px;
    color: var(--ink-soft);
    transition:
      background-color 160ms ease,
      color 160ms ease;
  }
  .tab.active {
    background: var(--c);
    color: var(--ink-c);
  }

  /* ── The wall with the focused game ────── */
  .column {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 688px;
    animation: slide-in 280ms var(--spring) both;
  }
  .stand {
    position: absolute;
    left: 112px;
    top: 152px;
    height: 300px;
  }
  /* without games, what stands on the board is the console's own tile */
  .empty-stand {
    display: flex;
    align-items: flex-end;
  }
  .console-tile {
    display: grid;
    place-items: center;
    width: 230px;
    height: 230px;
    border-radius: 30% 30% 12% 12%;
    background: var(--c);
    color: var(--c-ink);
    box-shadow: inset 0 -12px 0 rgb(0 0 0 / 0.1);
  }
  .board {
    position: absolute;
    left: 0;
    right: 0;
    top: 452px;
    height: 38px;
    display: flex;
    align-items: center;
    padding: 2px 40px 0 112px;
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
  .board span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.3;
  }
  .detail {
    position: absolute;
    left: 112px;
    top: 516px;
    width: 528px;
    height: 446px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }
  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 56px;
    line-height: 1;
    letter-spacing: -0.02em;
    text-wrap: balance;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
    /* the letters that go down (g, y) aren't cut */
    padding-bottom: 0.12em;
    max-width: 100%;
    flex: none;
  }
  h1.long {
    font-size: 46px;
  }
  h1.longer {
    font-size: 36px;
  }
  .facts,
  .played {
    margin: 6px 0 0;
    font-weight: 700;
    font-size: 25px;
    line-height: 1.3;
    flex: none;
  }
  .played {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
  }
  .played :global(svg) {
    flex: none;
  }
  .desc {
    flex: none;
    margin: 16px 0 0;
    font-size: 25px;
    line-height: 1.42;
    color: var(--wall-soft);
    display: -webkit-box;
    -webkit-line-clamp: 5;
    line-clamp: 5;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .file {
    margin: 16px 0 0;
    font-size: 23px;
    line-height: 1.35;
    color: var(--wall-soft);
    overflow-wrap: anywhere;
  }
  .via {
    margin: auto 0 0;
    padding-top: 14px;
    font-weight: 700;
    font-size: 23px;
    flex: none;
  }
  .via .own,
  .via .missing {
    margin-left: 6px;
    padding: 2px 12px 4px;
    border-radius: 999px;
    font-size: 21px;
    white-space: nowrap;
    background: var(--cloud);
    color: var(--ink);
  }
  .via .missing {
    background: var(--bad);
    color: #ffffff;
  }
  .note {
    margin: 18px 0 0;
    padding: 16px 20px;
    border-radius: 16px;
    background: var(--cloud);
    color: var(--ink);
    font-weight: 700;
    font-size: 23px;
    line-height: 1.35;
  }
  .position {
    position: absolute;
    left: 112px;
    bottom: 56px;
    display: flex;
    align-items: center;
    gap: 28px;
    margin: 0;
    font-weight: 700;
    font-size: 25px;
    white-space: nowrap;
  }
  .order {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .empty p {
    margin: 18px 0 0;
    font-size: 26px;
    line-height: 1.5;
    font-weight: 600;
  }
  .empty :global(.pad) {
    vertical-align: -6px;
  }
  .empty code {
    font-family: var(--font-body);
    font-weight: 700;
    padding: 2px 12px;
    border-radius: 10px;
    background: var(--cloud);
    color: var(--ink);
  }

  /* ── The shelves ───────────────────────── */
  .grid-window {
    position: absolute;
    left: 688px;
    right: 0;
    top: 128px;
    overflow: hidden;
    mask-image: linear-gradient(to top, transparent, #000 70px);
  }
  /* the rows that went up fade under the tabs */
  .grid-window.scrolled {
    mask-image: linear-gradient(to top, transparent, #000 70px, #000 calc(100% - 26px), transparent);
  }
  .grid {
    display: grid;
    align-content: start;
    padding-left: 64px;
    /* the boards, one under each row and on to the edge of the screen: a single
       background that repeats, also under the rows without games */
    background: linear-gradient(
        transparent calc(var(--pitch) - 12px),
        color-mix(in oklab, var(--c) 20%, var(--cloud)) 0 calc(var(--pitch) - 9px),
        color-mix(in oklab, var(--c) 58%, var(--sky-deep)) 0
      )
      0 0 / 100% var(--pitch) repeat-y;
    transition: transform 320ms var(--spring);
  }
  /* a jump by letter: straight there (the rows in between aren't drawn) */
  .grid.instant {
    transition: none;
  }
  .cell {
    position: relative;
    display: flex;
    align-items: flex-end;
    border-radius: 9px;
    text-align: left;
  }
  .cell.focus-ring.focused {
    transform: translateY(-14px) scale(1.04);
  }
  .place {
    border: 4px dashed color-mix(in oklab, var(--c) 40%, var(--sky-deep));
    border-bottom: 0;
    border-radius: 10px 10px 0 0;
  }
  .new-tag {
    position: absolute;
    left: -8px;
    top: 14px;
    padding: 5px 14px 4px 12px;
    border-radius: 4px 999px 999px 4px;
    background: var(--glint);
    color: #3b2c00;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 21px;
    line-height: 1;
    box-shadow: 0 4px 10px -4px rgb(0 0 0 / 0.4);
  }
  .mini-heart {
    position: absolute;
    right: -10px;
    top: -10px;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    padding-top: 1px;
    border-radius: 50%;
    background: var(--pop);
    color: #ffffff;
    font-size: 20px;
    line-height: 1;
    box-shadow: 0 0 0 4px var(--sky);
  }

  /* ── The letters ───────────────────────── */
  /* over the boards, on the background's color: the letters aren't crossed out */
  .rail {
    position: absolute;
    right: 90px;
    top: 160px;
    width: 56px;
    height: 780px;
    background: var(--sky);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .rail ol {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-around;
    align-items: center;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .rail li {
    display: grid;
    place-items: center;
    width: 34px;
    height: 26px;
    padding-top: 2px;
    border-radius: 8px;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 21px;
    line-height: 1;
    color: var(--ink-soft);
  }
  .rail li.now {
    height: 34px;
    background: var(--ink);
    color: var(--cloud);
    font-size: 25px;
    font-weight: 800;
  }
  .bubble {
    position: absolute;
    left: 1250px;
    top: 520px;
    translate: -50% -50%;
    display: grid;
    place-items: center;
    min-width: 200px;
    height: 200px;
    padding: 12px 40px 0;
    border-radius: 40px;
    background: color-mix(in oklab, var(--ink) 90%, transparent);
    color: var(--cloud);
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 120px;
    line-height: 1;
    z-index: 5;
    pointer-events: none;
    animation: bubble 650ms ease both;
  }
  @keyframes bubble {
    0% {
      opacity: 0;
      transform: scale(0.8);
    }
    15%,
    75% {
      opacity: 1;
      transform: scale(1);
    }
    100% {
      opacity: 0;
    }
  }
  @keyframes slide-in {
    from {
      transform: translateX(-60px);
    }
  }
</style>
