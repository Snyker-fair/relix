<script module>
  /** The last search: if you go to another screen and come back, it's still there */
  let lastQuery = ''
</script>

<script>
  /**
   * Search across every console, with the on-screen keyboard.
   * The keyboard on the left; on the right the results on their shelves, which
   * change with each letter. From the keyboard's right edge you move to the results.
   */
  import { untrack } from 'svelte'
  import { shelfGrid } from '../lib/core/boxes.js'
  import { gridWindow } from '../lib/core/gridWindow.js'
  import { gamePlatform } from '../lib/core/platforms.js'
  import { searchGames } from '../lib/core/search.js'
  import ChannelIcon from '../lib/ui/ChannelIcon.svelte'
  import { RELIX } from '../lib/ui/channels.js'
  import CoverArt from '../lib/ui/CoverArt.svelte'
  import { plural } from '../lib/ui/format.js'
  import { t } from '../lib/i18n/i18n.svelte.js'
  import HintBar from '../lib/ui/HintBar.svelte'
  import { pushHandler } from '../lib/ui/input.js'
  import Keyboard from '../lib/ui/Keyboard.svelte'
  import { library } from '../lib/ui/library.svelte.js'
  import { sound } from '../lib/ui/sound.js'
  import TopBar from '../lib/ui/TopBar.svelte'

  /**
   * @type {{
   *   onBack: () => void,
   *   onLaunch: (game: any) => void,
   *   onMenu: (game: any) => void,
   *   onSheet: (game: any) => void,
   *   onFocusGame: (gameId: string) => void,
   *   focusGameId?: string,
   * }}
   *   onFocusGame: which result has the focus ('' on the keyboard)
   *   focusGameId: coming back from a result (its sheet, its cover…): it has the focus
   */
  let { onBack, onLaunch, onMenu, onSheet, onFocusGame, focusGameId } = $props()

  // The shelves: air for the focused box and its ring, the box, the board and its name below
  const grid = shelfGrid(null, 996)
  const COLUMNS = grid.columns
  const AIR = 46
  const UNDER = 12 + 58
  const ROW_H = AIR + grid.h + UNDER
  /** The height the shelves are seen through */
  const VIEW = 844

  let query = $state(lastQuery)
  /** 'keys' (keyboard) or 'results' */
  let zone = $state('keys')
  let index = $state(0)
  let scrollRow = $state(0)
  /** @type {Keyboard | undefined} */
  let keyboard = $state()

  $effect(() => {
    lastQuery = query
  })

  const searching = $derived(query.trim().length > 0)
  const results = $derived(searching ? searchGames(library.all, query) : library.recent)
  // As in the library, only the rows on screen are drawn: all the results count, however many
  const drawn = $derived(gridWindow(results.length, scrollRow, { columns: COLUMNS, rows: Math.ceil(VIEW / ROW_H) }))

  // Coming back from a result, the focus is still on it
  untrack(() => {
    const i = focusGameId ? results.findIndex((g) => g.id === focusGameId) : -1
    if (i < 0) return
    zone = 'results'
    index = i
    scrollRow = Math.max(0, Math.floor(i / COLUMNS) - 1)
  })
  $effect(() => onFocusGame(zone === 'results' ? (results[index]?.id ?? '') : ''))

  // Another letter is another list: it shows from the top
  let shownQuery = untrack(() => query)
  $effect(() => {
    if (query === shownQuery) return
    shownQuery = query
    index = 0
    scrollRow = 0
  })
  // If the results change (a hidden game), the focus can't stay outside the list
  $effect(() => {
    if (index >= results.length) index = Math.max(0, results.length - 1)
    if (results.length === 0 && zone === 'results') zone = 'keys'
  })

  const row = $derived(Math.floor(index / COLUMNS))
  $effect(() => {
    if (row < scrollRow) scrollRow = row
    else if (row > scrollRow + 1) scrollRow = row - 1
  })

  /** @param {number} next */
  function move(next) {
    if (next < 0 || next >= results.length || next === index) return
    index = next
    sound.move()
  }

  /** @param {import('../lib/ui/input.js').Action} action */
  function onResults(action) {
    const col = index % COLUMNS
    if (action === 'left') {
      if (col > 0) return move(index - 1)
      zone = 'keys'
      keyboard?.enterFromRight()
      sound.move()
    } else if (action === 'right' && col < COLUMNS - 1) move(index + 1)
    else if (action === 'up') move(index - COLUMNS)
    else if (action === 'down') move(Math.min(index + COLUMNS, results.length - 1))
    else if (action === 'a') onLaunch(results[index])
    else if (action === 'y') (sound.select(), onMenu(results[index]))
    else if (action === 'rs') (sound.select(), onSheet(results[index]))
    else if (action === 'x') keyboard?.handle('x')
  }

  $effect(() =>
    pushHandler((action) => {
      if (action === 'b' || action === 'view') return (sound.back(), onBack())
      if (zone === 'results') return onResults(action)
      const used = keyboard?.handle(action)
      if (!used && action === 'right' && results.length > 0) {
        zone = 'results'
        index = Math.min(scrollRow * COLUMNS, results.length - 1)
        sound.move()
      }
    }),
  )
</script>

<TopBar>
  <h2>
    {#if searching}
      {results.length === 0 ? t('Nada con «{query}»', { query: query.trim() }) : plural(results.length, 'resultado', 'resultados')}
    {:else}
      {results.length > 0 ? t('Jugados hace poco') : t('Escribe para buscar')}
    {/if}
  </h2>
</TopBar>

<section class="wall side" style:--c={RELIX.color} style:--c-ink={RELIX.ink}>
  <p class="field" class:empty={!query}>
    <span class="lens"><ChannelIcon id="search" color="currentColor" size={32} /></span>
    {#if !query}<span class="caret" aria-hidden="true"></span>{/if}
    <span class="text">{query || t('Escribe un nombre')}</span>
    {#if query}<span class="caret" aria-hidden="true"></span>{/if}
  </p>
  <Keyboard bind:this={keyboard} bind:value={query} active={zone === 'keys'} />
  <p class="scope">{t('Busca en tus {games}, en todas las consolas.', { games: plural(library.all.length, 'juego', 'juegos') })}</p>
</section>

<section class="results">
  {#if results.length === 0}
    <p class="no-results">
      {searching
        ? t('Prueba con el comienzo de una palabra: "kin" encuentra Kingdom Hearts.')
        : t('Con el teclado de la izquierda. Los resultados aparecen mientras escribes.')}
    </p>
  {:else}
    <div class="grid-window" class:scrolled={scrollRow > 0} style:height="{VIEW}px">
      <div
        class="grid"
        style:grid-template-columns="repeat({COLUMNS}, {grid.w}px)"
        style:column-gap="{grid.gap}px"
        style:row-gap="{AIR}px"
        style:transform="translateY({-scrollRow * ROW_H}px)"
        style:padding-top="{drawn.firstRow * ROW_H + AIR}px"
        style:--board-at="{AIR + grid.h}px"
        style:--pitch="{ROW_H}px"
      >
        {#each results.slice(drawn.start, drawn.end) as game, k (game.id)}
          {@const i = drawn.start + k}
          {@const platform = gamePlatform(game)}
          <button
            class="cell"
            class:focused={zone === 'results' && i === index}
            style:--tint={platform.color}
            style:height="{grid.h + UNDER}px"
            onmouseenter={() => ((zone = 'results'), (index = i))}
            onclick={() => (zone === 'results' && i === index ? onLaunch(game) : ((zone = 'results'), (index = i)))}
          >
            <span class="cover focus-ring" class:focused={zone === 'results' && i === index}>
              <CoverArt {game} {platform} width={grid.w} height={grid.h} tile thumb />
            </span>
            <span class="name">{game.name}</span>
          </button>
        {/each}
      </div>
    </div>
  {/if}
</section>

<HintBar
  hints={zone === 'keys'
    ? [
        { button: 'a', label: t('Escribir') },
        { button: 'x', label: t('Borrar') },
        { button: 'y', label: t('Espacio') },
        { button: 'b', label: t('Volver') },
      ]
    : [
        { button: 'a', label: t('Jugar') },
        { button: 'y', label: t('Menú') },
        { button: 'rs', label: t('Ficha') },
        { button: 'x', label: t('Borrar') },
        { button: 'b', label: t('Volver') },
      ]}
/>

<style>
  h2 {
    margin: 0;
    padding-top: 4px;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 40px;
    line-height: 1.1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* ── Keyboard ────────────────────────── */
  .side {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 688px;
    padding: 164px 48px 0 112px;
  }
  .field {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 80px;
    margin: 0 0 36px;
    padding: 0 22px 0 18px;
    border-radius: 20px;
    background: #ffffff; /* in both themes, so it isn't mistaken for a key */
    color: #23304a;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 36px;
    white-space: nowrap;
    overflow: hidden;
  }
  .field .text {
    overflow: hidden;
    text-overflow: ellipsis;
    padding-top: 4px;
  }
  .field.empty {
    color: #56647e;
    font-size: 28px;
  }
  .lens {
    display: grid;
    place-items: center;
    flex: none;
    margin-right: 8px;
    color: #56647e;
  }
  .caret {
    flex: none;
    width: 4px;
    height: 42px;
    margin: 0 4px;
    border-radius: 2px;
    background: var(--pop);
    animation: blink 1s steps(2, start) infinite;
  }
  .scope {
    margin: 30px 0 0;
    font-size: 24px;
    color: var(--wall-soft);
  }

  /* ── Results, on their shelves ───────── */
  .results {
    position: absolute;
    left: 688px;
    right: 0;
    top: 128px;
  }
  /* "Nothing with…" under the results title. Careful: don't call it .empty, that's
     the empty field's class and it took away the space above the keyboard */
  .no-results {
    margin: 36px 112px 0 64px;
    max-width: 820px;
    font-size: 27px;
    line-height: 1.45;
    color: var(--ink-soft);
  }
  .grid-window {
    overflow: hidden;
    mask-image: linear-gradient(to top, transparent, #000 24px);
  }
  .grid-window.scrolled {
    mask-image: linear-gradient(to top, transparent, #000 24px, #000 calc(100% - 26px), transparent);
  }
  .grid {
    display: grid;
    align-content: start;
    padding-left: 64px;
    /* the boards, one under each row and on to the edge of the screen */
    background: linear-gradient(
        transparent var(--board-at),
        var(--cloud) 0 calc(var(--board-at) + 3px),
        var(--sky-deep) 0 calc(var(--board-at) + 12px),
        transparent 0
      )
      0 0 / 100% var(--pitch) repeat-y;
    transition: transform 320ms var(--spring);
  }
  .cell {
    display: flex;
    flex-direction: column;
    text-align: left;
  }
  .cover {
    border-radius: 9px;
  }
  .cover.focus-ring.focused {
    transform: translateY(-14px) scale(1.04);
  }
  .name {
    margin-top: 18px;
    font-weight: 700;
    font-size: 22px;
    line-height: 1.18;
    color: var(--ink-soft);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .cell.focused .name {
    color: var(--ink);
  }
  @keyframes blink {
    to {
      visibility: hidden;
    }
  }
</style>
