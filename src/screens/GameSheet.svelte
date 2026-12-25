<script>
  /**
   * A game's full sheet (Y › Game sheet, or clicking the right stick in the
   * library): on the wall, its box as big as it fits and, under the board, the time
   * you've played it and its last weeks; on the right, its screenshot, the whole
   * description and every piece of data ES-DE or Wikipedia left.
   * Only images: Relix doesn't play videos (it has about 1 GB as an App).
   *
   *   ↑ ↓  scroll the description     A  play       X  favorite
   *   Y    the game menu              B (or the right stick)  back
   *
   * Opened by "Surprise me", it says so at the top and the left stick picks another.
   */
  import { untrack } from 'svelte'
  import { fitBox } from '../lib/core/boxes.js'
  import { discCount } from '../lib/core/discs.js'
  import { getPlatform } from '../lib/core/platforms.js'
  import { weeklyTotals } from '../lib/core/playDays.js'
  import { brokenMedia, usableMedia } from '../lib/ui/activity.svelte.js'
  import ChannelIcon from '../lib/ui/ChannelIcon.svelte'
  import CoverArt from '../lib/ui/CoverArt.svelte'
  import { emulators } from '../lib/ui/emulators.svelte.js'
  import { formatPlaytime, plural, timeAgo } from '../lib/ui/format.js'
  import { gameInfo } from '../lib/ui/gameInfo.svelte.js'
  import HintBar from '../lib/ui/HintBar.svelte'
  import { pushHandler } from '../lib/ui/input.js'
  import { library } from '../lib/ui/library.svelte.js'
  import PadButton from '../lib/ui/PadButton.svelte'
  import { sound } from '../lib/ui/sound.js'
  import TopBar from '../lib/ui/TopBar.svelte'
  import WeekBars from '../lib/ui/WeekBars.svelte'
  import { i18n, t } from '../lib/i18n/i18n.svelte.js'

  /**
   * @type {{
   *   gameId: string,
   *   onBack: () => void,
   *   onLaunch: (game: any) => void,
   *   onMenu: (game: any) => void,
   *   onAnother?: () => void,
   * }}
   *   onAnother: it's a surprise (core/surprise.js); picks another one
   */
  let { gameId, onBack, onLaunch, onMenu, onAnother } = $props()

  const game = $derived(library.byId.get(gameId))
  // Hidden from its menu, or renamed to another id: back where it was opened from
  $effect(() => {
    if (!game) untrack(onBack)
  })

  const platform = $derived(game ? getPlatform(game.system) : null)
  const emulator = $derived(game ? emulators.forGame(game) : null)
  const favorite = $derived(game ? library.isFavorite(game) : false)
  const played = $derived(game ? library.playtime[game.id] : undefined)
  const lastPlayed = $derived(game ? library.lastPlayed[game.id] : undefined)
  const weeks = $derived(game ? weeklyTotals(library.playDays, { now: Date.now(), weeks: 8, id: game.id }) : [])
  const thisWeek = $derived(weeks.at(-1)?.seconds ?? 0)
  const hasWeeks = $derived(weeks.some((w) => w.seconds > 0))

  // The board goes where the time played leaves it: lower without weeks to show, so the
  // box is bigger. It's the same image the sheet already loads: no more memory
  const board = $derived(hasWeeks ? 748 : played ? 836 : 878)
  const box = $derived(platform ? fitBox(platform.coverAspect, 528, Math.min(board - 152, 660)) : { w: 0, h: 0 })

  /** ES-DE's rating (0 to 1) out of 5: "4,5" in Spanish, "4.5" in English */
  const stars = $derived(new Intl.NumberFormat(i18n.dateLocale, { maximumFractionDigits: 1 }))

  /** The data the game has, in order; the empty ones don't show. Its year and developer are on the board's label */
  const facts = $derived.by(() => {
    if (!game) return []
    return [
      { label: t('Género'), value: game.genre },
      { label: t('Distribuidora'), value: game.publisher },
      {
        label: t('Calificación'),
        value: game.rating ? t('{n} de 5', { n: stars.format(game.rating * 5) }) : '',
      },
      { label: t('Discos'), value: discCount(game) > 0 ? String(discCount(game)) : '' },
      { label: t('Se abre con'), value: emulator?.name ?? '' },
      { label: t('Archivo'), value: game.path.split('/').pop() ?? '', whole: true },
    ].filter((f) => f.value)
  })

  /** On the board's edge, like in a museum: when it's from and who made it */
  const label = $derived(game ? [game.year, game.developer].filter(Boolean).join(', ') || (platform?.name ?? '') : '')

  const shot = $derived(usableMedia(game?.background))
  const logo = $derived(usableMedia(game?.logo))

  // The description scrolls with ↑ ↓ when it doesn't fit
  /** @type {HTMLElement | undefined} */
  let descEl = $state()
  let scroll = $state(0)
  let maxScroll = $state(0)
  $effect(() => {
    game?.description
    if (!descEl) return
    const el = descEl
    const measure = () => (maxScroll = Math.max(0, el.scrollHeight - el.clientHeight))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  })
  $effect(() => {
    if (descEl) descEl.scrollTop = scroll
  })
  const STEP = 130

  /** @param {1 | -1} direction */
  function scrollBy(direction) {
    const next = Math.max(0, Math.min(maxScroll, scroll + direction * STEP))
    if (next === scroll) return
    scroll = next
    sound.move()
  }

  $effect(() =>
    pushHandler((action) => {
      if (!game) return
      if (action === 'down') scrollBy(1)
      else if (action === 'up') scrollBy(-1)
      else if (action === 'a') emulator ? onLaunch(game) : sound.error()
      else if (action === 'x') (library.toggleFavorite(game), sound.favorite())
      else if (action === 'y') (sound.select(), onMenu(game))
      else if (action === 'b' || action === 'rs') (sound.back(), onBack())
      else if (action === 'ls' && onAnother) (sound.select(), onAnother())
    }),
  )
</script>

{#if game && platform}
  <TopBar>
    {#if onAnother}
      <span class="pill surprise"><ChannelIcon id="dice" color="currentColor" size={30} />{t('Sorpréndeme')}</span>
    {/if}
    <span class="pill" style:background={platform.color} style:color={platform.ink}>
      <ChannelIcon id={platform.id} color="currentColor" size={30} />
      {platform.name}
    </span>
  </TopBar>

  <aside class="wall side" style:--c={platform.color} style:--c-ink={platform.ink} style:--tint={platform.color}>
    <div class="cover-area" style:height="{board}px">
      <div class="cover">
        <CoverArt {game} {platform} width={box.w} height={box.h} />
        {#if favorite}<span class="heart" aria-label={t('Favorito')}>♥</span>{/if}
      </div>
    </div>
    <div class="board" style:top="{board}px"><span>{label}</span></div>

    <section class="time" style:top="{board + 38}px" aria-label={t('Tiempo jugado')}>
      {#if played}
        <p class="total">
          <strong>{formatPlaytime(played.seconds)}</strong>
          <span>
            {t('en {sessions}', { sessions: plural(played.plays, 'partida', 'partidas') })}{#if lastPlayed}, {t('la última {when}', {
                when: timeAgo(lastPlayed),
              })}{/if}
          </span>
        </p>
      {:else}
        <p class="total"><span>{t('Todavía no lo juegas.')}</span></p>
      {/if}
      {#if hasWeeks}
        <WeekBars
          {weeks}
          height={96}
          label={t('Tiempo jugado por semana')}
          nowLabel={thisWeek > 0 ? t('esta semana') : t('esta semana, nada')}
        />
      {:else if played}
        <p class="note">{t('Las semanas se cuentan desde la 1.3.0: aparecen cuando vuelvas a jugarlo.')}</p>
      {/if}
    </section>
  </aside>

  <main class="main" class:pictured={Boolean(shot)}>
    <div class="head">
      {#if logo}
        <img class="logo" src={logo} alt={game.name} onerror={() => brokenMedia.add(logo)} />
      {/if}
      <h1 class:long={game.name.length > 24} class:longer={game.name.length > 44} class:hidden={Boolean(logo)}>{game.name}</h1>

      <dl class="facts">
        {#each facts as fact (fact.label)}
          <div class:whole={fact.whole}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        {/each}
      </dl>
    </div>

    {#if shot}
      <div class="picture"><img src={shot} alt="" decoding="async" onerror={() => brokenMedia.add(shot)} /></div>
    {/if}

    <div class="desc-box" class:more={scroll < maxScroll} class:scrolled={scroll > 0}>
      {#if game.description}
        <p class="desc" bind:this={descEl}>{game.description}</p>
      {:else}
        <p class="desc empty">
          {t('Este juego no tiene descripción.')}
          {#if gameInfo.canFill(game)}
            {t('Búscala en Wikipedia desde el menú:')} <PadButton name="y" size={28} /> › {t('Buscar información…')}
          {/if}
        </p>
      {/if}
    </div>
  </main>

  <HintBar
    hints={[
      { button: 'a', label: emulator ? t('Jugar') : t('No disponible') },
      { button: 'y', label: t('Menú') },
      { button: 'x', label: favorite ? t('Quitar favorito') : t('Favorito') },
      ...(onAnother ? [{ button: /** @type {const} */ ('ls'), label: t('Otro') }] : []),
      ...(maxScroll > 0 ? [{ button: /** @type {const} */ ('down'), also: /** @type {const} */ ('up'), label: t('Desplazar') }] : []),
      { button: 'b', label: t('Volver') },
    ]}
  />
{/if}

<style>
  .pill {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 60px;
    margin-right: 14px;
    padding: 3px 28px 0 20px;
    border-radius: 999px;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 27px;
    white-space: nowrap;
  }
  .pill :global(svg) {
    margin-top: -3px;
  }
  .surprise {
    background: var(--pop);
    color: var(--on-color);
  }

  /* ── The wall: the box and the time played ── */
  .side {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 688px;
  }
  .cover-area {
    position: absolute;
    left: 112px;
    top: 0;
    width: 528px;
    display: flex;
    justify-content: center;
    align-items: flex-end;
  }
  .cover {
    position: relative;
    border-radius: 14px;
    box-shadow: 16px 0 26px -12px rgb(0 0 0 / 0.4);
    animation: drop 320ms var(--spring) both;
  }
  .heart {
    position: absolute;
    right: -20px;
    top: -20px;
    display: grid;
    place-items: center;
    width: 60px;
    height: 60px;
    padding-top: 3px;
    border-radius: 50%;
    background: var(--pop);
    color: #ffffff;
    font-size: 32px;
    line-height: 1;
    box-shadow: 0 0 0 6px #ffffff;
  }
  .board {
    position: absolute;
    left: 0;
    right: 0;
    height: 38px;
    display: flex;
    align-items: center;
    padding: 2px 40px 0 112px;
    background: var(--board);
    border-top: 4px solid var(--board-edge);
    color: #ffffff;
    font-weight: 700;
    font-size: 22px;
    line-height: 1.3;
  }
  .board span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .time {
    --bar: color-mix(in oklab, var(--wall-ink) 48%, var(--wall));
    --bar-now: var(--wall-ink);
    --bar-text: var(--wall-soft);
    --bar-line: color-mix(in oklab, var(--wall-ink) 40%, transparent);
    position: absolute;
    left: 112px;
    width: 528px;
    padding-top: 14px;
  }
  .total {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 0 14px;
    margin: 0;
    font-weight: 700;
    font-size: 25px;
    line-height: 1.35;
  }
  .total strong {
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 46px;
    line-height: 1.1;
  }
  .time .note {
    margin: 4px 0 0;
    font-size: 23px;
    line-height: 1.35;
    color: var(--wall-soft);
  }

  /* ── What's known about it ─────────────── */
  .main {
    position: absolute;
    left: 752px;
    right: 112px;
    top: 164px;
    bottom: 116px;
    display: grid;
    grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
    gap: 30px 48px;
  }
  .main.pictured {
    grid-template-columns: minmax(0, 1fr) 436px;
  }
  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 80px;
    line-height: 0.98;
    letter-spacing: -0.025em;
    text-wrap: balance;
  }
  h1.long {
    font-size: 58px;
  }
  h1.longer {
    font-size: 44px;
  }
  h1.hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .logo {
    display: block;
    max-width: 520px;
    max-height: 150px;
    object-fit: contain;
    object-position: left bottom;
  }
  .facts {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px 32px;
    margin: 24px 0 0;
  }
  .main:not(.pictured) .facts {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .facts .whole {
    grid-column: 1 / -1;
  }
  dt {
    font-size: 22px;
    line-height: 1.2;
    color: var(--ink-soft);
  }
  dd {
    margin: 1px 0 0;
    font-weight: 700;
    font-size: 26px;
    line-height: 1.25;
    text-wrap: balance;
  }
  .whole dd {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  /* the screenshot, hung on the wall in its frame */
  .picture {
    align-self: start;
    width: 436px;
    padding: 12px;
    border-radius: 14px;
    background: var(--cloud);
    box-shadow: 0 18px 30px -22px rgb(var(--shadow) / 0.6);
  }
  .picture img {
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    border-radius: 6px;
    object-fit: cover;
  }
  .desc-box {
    position: relative;
    grid-column: 1 / -1;
    min-height: 0;
  }
  .desc {
    height: 100%;
    margin: 0;
    overflow: hidden;
    font-size: 27px;
    line-height: 1.5;
    white-space: pre-line;
    scroll-behavior: smooth;
  }
  .desc-box.more .desc {
    mask-image: linear-gradient(to top, transparent, #000 90px);
  }
  .desc-box.scrolled .desc {
    mask-image: linear-gradient(to bottom, transparent, #000 60px);
  }
  .desc-box.more.scrolled .desc {
    mask-image: linear-gradient(to bottom, transparent, #000 60px, #000 calc(100% - 90px), transparent);
  }
  .desc.empty {
    color: var(--ink-soft);
  }
  .desc.empty :global(.pad) {
    vertical-align: -5px;
  }
  @media (prefers-reduced-motion: reduce) {
    .desc {
      scroll-behavior: auto;
    }
  }
  /* it's put on the board: it comes down and settles */
  @keyframes drop {
    from {
      opacity: 0;
      transform: translateY(-30px);
    }
  }
</style>
