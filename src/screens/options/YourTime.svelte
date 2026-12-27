<script>
  /**
   * Options › Your time: how much you've played, by week, month and console, and the
   * games you've played most, standing on a board with their hours on its edge.
   * It's read-only: there's nothing to focus.
   */
  import { standBoxes } from '../../lib/core/boxes.js'
  import { monthKey, monthName, monthSummary, previousMonth } from '../../lib/core/monthly.js'
  import { gamePlatform, getPlatform } from '../../lib/core/platforms.js'
  import { weeklyTotals } from '../../lib/core/playDays.js'
  import { mostPlayed, totalSeconds } from '../../lib/core/userData.js'
  import { t } from '../../lib/i18n/i18n.svelte.js'
  import CoverArt from '../../lib/ui/CoverArt.svelte'
  import { formatPlaytime } from '../../lib/ui/format.js'
  import { library } from '../../lib/ui/library.svelte.js'
  import WeekBars from '../../lib/ui/WeekBars.svelte'

  /** Only the games still on the USB drive count */
  const inLibrary = (/** @type {string} */ id) => library.byId.has(id)
  const total = $derived(totalSeconds(library.playtime, inLibrary))

  // The last 8 weeks; they're counted since 1.3.0
  const weeks = $derived(weeklyTotals(library.playDays, { now: Date.now(), weeks: 8, keep: inLibrary }))
  const thisWeek = $derived(weeks.at(-1)?.seconds ?? 0)
  const hasWeeks = $derived(weeks.some((w) => w.seconds > 0))

  // This month and the last one (core/monthly.js): how much and which game the most
  const months = $derived.by(() => {
    const now = monthKey(Date.now())
    return [now, previousMonth(now)].map((month) => {
      const summary = monthSummary(library.playDays, month, { playtime: library.playtime, keep: inLibrary })
      return {
        month,
        name: monthName(month),
        game: summary.top[0] ? (library.byId.get(summary.top[0].id)?.name ?? '') : '',
        seconds: summary.seconds,
      }
    })
  })

  /** The consoles you've played most, with their hours */
  const consoles = $derived.by(() => {
    /** @type {Map<string, number>} */
    const seconds = new Map()
    for (const [id, stats] of Object.entries(library.playtime)) {
      const game = library.byId.get(id)
      if (game) seconds.set(game.system, (seconds.get(game.system) ?? 0) + stats.seconds)
    }
    return [...seconds]
      .map(([id, s]) => ({ platform: /** @type {NonNullable<ReturnType<typeof getPlatform>>} */ (getPlatform(id)), seconds: s }))
      .sort((a, b) => b.seconds - a.seconds)
      .slice(0, 5)
  })
  const mostHours = $derived(consoles[0]?.seconds ?? 1)

  const SHELF = { width: 1056, height: 214, gap: 40, min: 6, max: 6 }
  const top = $derived.by(() => {
    const games = mostPlayed(library.playtime, inLibrary, 6).map((entry) => ({
      ...entry,
      game: /** @type {import('../../lib/ui/library.svelte.js').LibraryGame} */ (library.byId.get(entry.id)),
    }))
    const sizes = standBoxes(games.map((g) => gamePlatform(g.game)), SHELF)
    return games.slice(0, sizes.length).map((g, i) => ({ ...g, ...sizes[i] }))
  })
</script>

{#if total > 0}
  <section class="time" aria-label={t('Tu tiempo')}>
    <div class="figures">
      <p>
        <strong>{formatPlaytime(total)}</strong>
        <span>{t('en total')}</span>
      </p>
      {#if hasWeeks}
        <p>
          <strong>{thisWeek > 0 ? formatPlaytime(thisWeek) : '0 min'}</strong>
          <span>{t('esta semana')}</span>
        </p>
      {/if}
      {#each months as m (m.month)}
        {#if m.seconds > 0}
          <p>
            <strong>{formatPlaytime(m.seconds)}</strong>
            <span>{m.game ? t('en {month}, sobre todo {game}', { month: m.name, game: m.game }) : t('en {month}', { month: m.name })}</span>
          </p>
        {/if}
      {/each}
    </div>

    <div class="charts">
      <div>
        <h3>{t('Por semana')}</h3>
        {#if hasWeeks}
          <WeekBars {weeks} height={196} label={t('Tiempo jugado por semana')} />
        {:else}
          <p class="note">{t('Las semanas se cuentan desde la 1.3.0.')}</p>
        {/if}
      </div>
      <div>
        <h3>{t('Por consola')}</h3>
        <ul class="consoles">
          {#each consoles as c (c.platform.id)}
            <li>
              <span class="name">{c.platform.shortName}</span>
              <span class="track">
                <i style:width="{Math.max(2, (c.seconds / mostHours) * 100)}%" style:background={c.platform.color}></i>
                <span>{formatPlaytime(c.seconds)}</span>
              </span>
            </li>
          {/each}
        </ul>
      </div>
    </div>

    <h3 class="over">{t('Lo que más juegas')}</h3>
    <ol class="top">
      {#each top as entry (entry.id)}
        <li style:width="{entry.w}px" title={entry.game.name}>
          <CoverArt game={entry.game} platform={gamePlatform(entry.game)} width={entry.w} height={entry.h} thumb />
          <span>{formatPlaytime(entry.seconds)}</span>
        </li>
      {/each}
    </ol>
  </section>
{:else}
  <section class="time" aria-label={t('Tu tiempo')}>
    <p class="none">{t('Aún no hay partidas contadas. El tiempo se suma solo cuando vuelves de un juego.')}</p>
    <ol class="top">
      {#each { length: 5 } as _, i (i)}<li class="place"></li>{/each}
    </ol>
  </section>
{/if}

<style>
  .time {
    position: absolute;
    left: 752px;
    right: 0;
    top: 160px;
    bottom: 112px;
    display: flex;
    flex-direction: column;
  }
  .figures {
    display: flex;
    gap: 44px;
    margin-right: 112px;
  }
  .figures p {
    margin: 0;
    max-width: 300px;
  }
  .figures strong {
    display: block;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 50px;
    line-height: 1;
    letter-spacing: -0.02em;
    white-space: nowrap;
  }
  .figures span {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-weight: 700;
    font-size: 23px;
    line-height: 1.25;
    color: var(--ink-soft);
  }
  .charts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 64px;
    margin: 26px 112px 0 0;
  }
  h3 {
    margin: 0 0 12px;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 28px;
    line-height: 1.1;
  }
  .note {
    margin: 0;
    font-size: 24px;
    color: var(--ink-soft);
  }
  .consoles {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 14px;
  }
  .consoles li {
    display: flex;
    align-items: center;
    gap: 16px;
    height: 32px;
    font-weight: 700;
    font-size: 24px;
    line-height: 1;
  }
  .consoles .name {
    flex: none;
    width: 132px;
  }
  /* the longest bar leaves room for its hours */
  .track {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    padding-right: 118px;
  }
  .track i {
    flex: none;
    height: 20px;
    border-radius: 0 4px 4px 0;
  }
  .track span {
    color: var(--ink-soft);
    white-space: nowrap;
  }

  /* ── The most played, on their board ── */
  .over {
    margin: auto 0 16px;
  }
  .top {
    display: flex;
    align-items: flex-end;
    gap: 40px;
    list-style: none;
    margin: 0 0 0 -64px;
    padding: 0 112px 0 64px;
    border-bottom: 44px solid var(--sky-deep);
    box-shadow: inset 0 -4px 0 var(--cloud);
  }
  .top li {
    position: relative;
    flex: none;
    margin-bottom: 4px;
  }
  /* the hours, on the board's edge */
  .top li span {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(100% + 13px);
    text-align: center;
    font-weight: 700;
    font-size: 24px;
    line-height: 1.1;
    white-space: nowrap;
  }
  .none {
    max-width: 860px;
    margin: 8px 0 auto;
    font-size: 27px;
    line-height: 1.45;
    color: var(--ink-soft);
  }
  .place {
    width: 150px;
    height: 211px;
    border: 4px dashed var(--sky-deep);
    border-bottom: 0;
    border-radius: 10px 10px 0 0;
  }
</style>
