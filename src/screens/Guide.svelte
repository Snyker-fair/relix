<script>
  /**
   * A console's guide: how to install its emulator, which files it needs, where
   * the games go and how to test. On its wall, some of its games (or the places
   * waiting for them) and what Relix already knows (emulator installed, games found);
   * at the bottom, where to download it on the PC.
   *
   *   ↑ ↓  go through the steps    LB / RB  another console    B  back
   */
  import { untrack } from 'svelte'
  import { standBoxes } from '../lib/core/boxes.js'
  import { DEVSTORE_LABEL, guideSteps, richText } from '../lib/core/guides.js'
  import { getPlatform, PLATFORMS } from '../lib/core/platforms.js'
  import CoverArt from '../lib/ui/CoverArt.svelte'
  import { emulators } from '../lib/ui/emulators.svelte.js'
  import { plural } from '../lib/ui/format.js'
  import HintBar from '../lib/ui/HintBar.svelte'
  import { pushHandler } from '../lib/ui/input.js'
  import { library } from '../lib/ui/library.svelte.js'
  import PickerBar from '../lib/ui/PickerBar.svelte'
  import { shelf } from '../lib/ui/shelf.svelte.js'
  import { sound } from '../lib/ui/sound.js'
  import WallColumn from '../lib/ui/WallColumn.svelte'
  import { listJoin, t } from '../lib/i18n/i18n.svelte.js'

  /** @type {{ systemId: string, onBack: (systemId: string) => void }} */
  let { systemId, onBack } = $props()

  // You can move to another console with LB / RB without leaving the guide
  // svelte-ignore state_referenced_locally
  let currentId = $state(systemId)
  let index = $state(0)

  const platform = $derived(/** @type {import('../lib/core/platforms.js').Platform} */ (getPlatform(currentId)))
  const emulator = $derived(emulators.forPlatform(platform))
  const others = $derived(platform.emulators.filter((e) => e.id !== emulator?.id))
  const installed = $derived(emulator ? emulators.isInstalled(emulator) : null)
  const games = $derived(library.gamesFor(currentId).length)
  /** What stands on its board: its games or, without any, the places they'll take */
  const standing = $derived(shelf.best(library.gamesFor(currentId), 3))
  const sizes = $derived(
    standBoxes(standing.length > 0 ? standing.map(() => platform) : [platform, platform, platform], { width: 528, height: 280, gap: 18, min: 2, max: 3 }),
  )
  const folder = $derived(library.romFolderPath(currentId))
  const steps = $derived(guideSteps(platform, emulator, { folder, installed, games }))

  // On entering, it asks again what's installed (maybe you just installed it)
  $effect(() => {
    untrack(() => emulators.check())
  })

  // Steps that slide: the one being read stays fully in view
  let scroll = $state(0)
  /** @type {HTMLElement | undefined} */
  let list = $state()
  $effect(() => {
    const el = /** @type {HTMLElement | undefined} */ (list?.children[index])
    const view = list?.parentElement?.clientHeight ?? 0
    if (!list || !el || !view) return
    const MARGIN = 28
    const top = el.offsetTop
    const bottom = top + el.offsetHeight
    const max = Math.max(0, list.scrollHeight - view)
    untrack(() => {
      let next = scroll
      if (top - next < MARGIN) next = top - MARGIN
      else if (bottom - next > view - MARGIN) next = bottom - view + MARGIN
      // A step taller than the window: it's shown from its title
      if (el.offsetHeight > view - 2 * MARGIN) next = top - MARGIN
      scroll = Math.max(0, Math.min(next, max))
    })
  })

  /** @param {number} delta */
  function switchConsole(delta) {
    const i = PLATFORMS.findIndex((p) => p.id === currentId) + delta
    if (i < 0 || i >= PLATFORMS.length) return sound.error()
    currentId = PLATFORMS[i].id
    index = 0
    scroll = 0
    sound.move()
  }

  /** @param {number} next */
  function move(next) {
    if (next < 0 || next >= steps.length || next === index) return
    index = next
    sound.move()
  }

  $effect(() =>
    pushHandler((action) => {
      if (action === 'up') move(index - 1)
      else if (action === 'down') move(index + 1)
      else if (action === 'lb') switchConsole(-1)
      else if (action === 'rb') switchConsole(1)
      else if (action === 'b' || action === 'y') (sound.back(), onBack(currentId))
    }),
  )

  /** A step's state: ready, missing or (null) can't be known from Relix */
  /** @param {boolean | null | undefined} done */
  const stateOf = (done) => (done === true ? 'ok' : done === false ? 'missing' : 'info')
</script>

<PickerBar
  title={t('Guía de {console}', { console: platform.shortName })}
  index={PLATFORMS.findIndex((p) => p.id === currentId)}
  total={PLATFORMS.length}
  many
  previous={t('Consola anterior')}
  next={t('Consola siguiente')}
/>

<WallColumn
  color={platform.color}
  ink={platform.ink}
  title={platform.name}
  label={t('{maker}, {year}', { maker: platform.maker, year: platform.year })}
>
  {#snippet stand()}
    {#key currentId}
      <div class="stand">
        {#each sizes as size, i (i)}
          {#if standing[i]}
            <div class="box" style:--i={i}>
              <CoverArt game={standing[i]} {platform} width={size.w} height={size.h} thumb />
            </div>
          {:else}
            <div class="box place" style:--i={i} style:width="{size.w}px" style:height="{size.h}px"></div>
          {/if}
        {/each}
      </div>
    {/key}
  {/snippet}

  <p>
    {#if emulator}
      {t('Se abre con {emulator}', { emulator: emulator.name })}
    {:else}
      {t('Con Cemu, desde Dev Home')}
    {/if}
  </p>
  {#if emulator && others.length > 0}
    <p class="small">
      {t('También: {emulators}. Se cambia en', { emulators: listJoin(others.map((e) => e.name)) })}
      <strong>{t('≡ › Consolas')}</strong>.
    </p>
  {/if}

  <ul class="checks">
    <li>
      <span class="mark {emulator ? stateOf(installed) : 'info'}" aria-hidden="true">{emulator && installed === true ? '✓' : emulator && installed === false ? '✗' : '?'}</span>
      {#if !emulator}
        {t('Relix aún no puede abrirlo')}
      {:else if installed === true}
        {t('Emulador instalado')}
      {:else if installed === false}
        {t('Emulador sin instalar')}
      {:else}
        {t('Se revisa en la Xbox')}
      {/if}
    </li>
    <li>
      <span class="mark {games > 0 ? 'ok' : 'missing'}" aria-hidden="true">{games > 0 ? '✓' : '✗'}</span>
      {games > 0 ? t('{games} en el USB', { games: plural(games, 'juego', 'juegos') }) : t('Aún no hay juegos')}
    </li>
  </ul>

  <p class="ask">
    {t('Descárgalo en el PC desde')} <strong>{t(DEVSTORE_LABEL)}</strong>
  </p>
</WallColumn>

{#key currentId}
  <div class="steps-window">
    <ol class="steps" bind:this={list} style:transform="translateY({-scroll}px)">
      {#each steps as step, i (step.id)}
        {@const state = stateOf(step.done)}
        <li class="step" class:focused={i === index}>
          <span class="num {state}">{state === 'ok' ? '✓' : i + 1}</span>
          <div class="body">
            <h2>
              {step.title}
              {#if state === 'ok'}<small class="ok">{t('Listo')}</small>{:else if state === 'missing'}<small
                  class="missing">{t('Falta')}</small
                >{/if}
            </h2>
            {#each step.lines.filter(Boolean) as line, j (j)}
              <p>
                {#each richText(line) as part, k (k)}
                  {#if part.kind === 'bold'}<strong>{part.text}</strong>{:else if part.kind === 'code'}<code>{part.text}</code>{:else}{part.text}{/if}
                {/each}
              </p>
            {/each}
          </div>
        </li>
      {/each}
    </ol>
  </div>
{/key}

<HintBar
  hints={[
    { button: 'lb', also: 'rb', label: t('Otra consola') },
    { button: 'b', label: t('Volver') },
  ]}
/>

<style>
  .stand {
    display: flex;
    align-items: flex-end;
    gap: 18px;
  }
  .box {
    flex: none;
    border-radius: 10px;
    box-shadow: 10px 0 18px -10px rgb(0 0 0 / 0.35);
    animation: drop 320ms calc(var(--i) * 40ms) var(--spring) both;
  }
  .box.place {
    border: 4px dashed color-mix(in oklab, var(--wall-ink) 45%, transparent);
    border-bottom: 0;
    border-radius: 12px 12px 0 0;
    box-shadow: none;
  }
  @keyframes drop {
    from {
      opacity: 0;
      transform: translateY(-26px);
    }
  }
  .checks {
    list-style: none;
    margin: 20px 0 0;
    padding: 6px 18px 6px 14px;
    border-radius: 18px;
    background: var(--cloud);
    color: var(--ink);
  }
  .checks li {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 8px 0;
    font-weight: 700;
    font-size: 25px;
    line-height: 1.2;
  }
  .checks li + li {
    border-top: 2px solid var(--sky);
  }
  .mark {
    display: grid;
    place-items: center;
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--sky);
    color: var(--ink-soft);
    font-size: 22px;
    line-height: 1;
  }
  .mark.ok {
    background: var(--ok-bg);
    color: var(--ok-ink);
  }
  .mark.missing {
    background: var(--bad);
    color: #ffffff;
  }
  .ask strong {
    display: block;
  }

  /* ── Steps: flat, set apart by a line; the one being read is a card ── */
  .steps-window {
    position: absolute;
    left: 720px;
    right: 80px;
    top: 134px;
    bottom: 112px;
    overflow: hidden;
    mask-image: linear-gradient(transparent, #000 14px, #000 calc(100% - 26px), transparent);
  }
  .steps {
    position: relative;
    list-style: none;
    margin: 0;
    padding: 20px 32px 32px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    transition: transform 260ms var(--spring);
  }
  .step {
    position: relative;
    display: flex;
    gap: 22px;
    padding: 18px 28px 22px 14px;
    border-radius: 24px;
  }
  .step + .step::before {
    content: '';
    position: absolute;
    left: 98px;
    right: 24px;
    top: -8px;
    height: 2px;
    background: var(--sky-deep);
  }
  .step.focused {
    background: var(--cloud);
  }
  .step.focused::before,
  .step.focused + .step::before {
    opacity: 0;
  }
  .num {
    flex: none;
    display: grid;
    place-items: center;
    width: 62px;
    height: 62px;
    border-radius: 19px;
    background: var(--cloud);
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 32px;
    line-height: 1;
    padding-top: 4px;
  }
  .step.focused .num {
    background: var(--sky);
  }
  .step .num.ok {
    background: var(--ok-bg);
    color: var(--ok-ink);
  }
  .step .num.missing {
    background: var(--bad);
    color: #ffffff;
  }
  .body {
    min-width: 0;
  }
  h2 {
    display: flex;
    align-items: baseline;
    gap: 16px;
    margin: 12px 0 6px;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 32px;
    line-height: 1.15;
  }
  h2 small {
    font-family: var(--font-body);
    font-weight: 700;
    font-size: 23px;
  }
  h2 .ok {
    color: var(--ok-ink);
  }
  h2 .missing {
    color: var(--bad);
  }
  .body p {
    margin: 8px 0 0;
    font-size: 25px;
    line-height: 1.42;
    color: var(--ink-soft);
  }
  .body strong {
    color: var(--ink);
  }
  .body code {
    font-family: var(--font-body);
    font-weight: 700;
    color: var(--ink);
    background: var(--cloud);
    padding: 0 10px 2px;
    border-radius: 8px;
    overflow-wrap: anywhere;
  }
  .step.focused code {
    background: var(--sky);
  }
</style>
