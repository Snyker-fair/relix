<script>
  /**
   * Picking a cover by hand: for the games whose name didn't lead to a safe
   * cover (nicknames like "GT4", short names like "Persona 4"),
   * or to change a game's cover from its menu (Y).
   * It shows libretro's closest candidates; A saves the chosen one,
   * X keeps the color cover and LB/RB move to the previous or next game.
   */
  import { untrack } from 'svelte'
  import { fitBox } from '../lib/core/boxes.js'
  import { getPlatform } from '../lib/core/platforms.js'
  import ChannelIcon from '../lib/ui/ChannelIcon.svelte'
  import { covers } from '../lib/ui/covers.svelte.js'
  import GameWall from '../lib/ui/GameWall.svelte'
  import HintBar from '../lib/ui/HintBar.svelte'
  import { pushHandler } from '../lib/ui/input.js'
  import { library } from '../lib/ui/library.svelte.js'
  import PadButton from '../lib/ui/PadButton.svelte'
  import PickerBar from '../lib/ui/PickerBar.svelte'
  import { sound } from '../lib/ui/sound.js'
  import TopBar from '../lib/ui/TopBar.svelte'
  import { t } from '../lib/i18n/i18n.svelte.js'
  import './pickers.css'

  /**
   * gameId: change the cover of a single game (from the Y menu), even if it has one
   * @type {{ onBack: () => void, onToast: (message: string) => void, gameId?: string }}
   */
  let { onBack, onToast, gameId } = $props()

  const COLUMNS = 4

  let gameIndex = $state(0)
  let focus = $state(0)
  /** null while the candidates are being looked for */
  /** @type {import('../lib/ui/covers.svelte.js').PickerCandidate[] | null} */
  let candidates = $state(null)
  let loadError = $state('')
  /** The candidate being saved (-1 = none) */
  let saving = $state(-1)
  /** Images that didn't load */
  /** @type {string[]} */
  let broken = $state([])

  const single = $derived(gameId !== undefined)
  const pending = $derived(
    single ? [library.byId.get(/** @type {string} */ (gameId))].filter((g) => g !== undefined) : covers.pending,
  )
  const game = $derived(pending[Math.min(gameIndex, pending.length - 1)])
  const currentId = $derived(game?.id)
  const platform = $derived(game ? getPlatform(game.system) : null)
  const fileName = $derived(game?.path.split('/').pop() ?? '')

  // When the game changes, look for its candidates (by id: the library
  // rebuilds when covers are saved, and that's no reason to search again)
  $effect(() => {
    if (!currentId) return
    const current = untrack(() => game)
    if (!current) return
    candidates = null
    loadError = ''
    focus = 0
    let cancelled = false
    covers
      .candidatesFor(current)
      .then((list) => !cancelled && (candidates = list))
      .catch((e) => {
        if (cancelled) return
        candidates = []
        loadError = e instanceof Error ? e.message : t('No se pudieron cargar las portadas.')
      })
    return () => (cancelled = true)
  })

  /** The size of a candidate's box: whole, with its console's shape */
  const box = $derived(fitBox(platform?.coverAspect ?? 0.71, 236, 282))

  /** @param {number} next */
  function move(next) {
    if (!candidates || next < 0 || next >= candidates.length || next === focus) return
    focus = next
    sound.move()
  }

  /** @param {number} delta */
  function switchGame(delta) {
    const next = Math.min(gameIndex, pending.length - 1) + delta
    if (saving >= 0 || next < 0 || next >= pending.length) return
    gameIndex = next
    sound.move()
  }

  async function choose() {
    const candidate = candidates?.[focus]
    if (!game || !candidate || saving >= 0) return
    const current = game
    saving = focus
    sound.select()
    try {
      await covers.choose(current, candidate.name)
      sound.favorite()
      onToast(t('Portada guardada: {game}', { game: current.name }))
      if (single) onBack()
      // Otherwise, the game leaves the list: the next one stays in the same position
    } catch (e) {
      sound.error()
      onToast(e instanceof Error ? e.message : t('No se pudo guardar la portada.'))
    } finally {
      saving = -1
    }
  }

  async function skip() {
    if (!game || saving >= 0) return
    const current = game // when skipped it leaves the list
    try {
      await covers.useColor(current)
      sound.back()
      onToast(t('{game} queda con su portada de color', { game: current.name }))
      if (single) onBack()
    } catch (e) {
      sound.error()
      onToast(e instanceof Error ? e.message : t('No se pudo quitar la portada.'))
    }
  }

  /** @type {Array<{ button: import('../lib/ui/input.js').Action, label: string }>} */
  const hints = $derived.by(() => {
    if (!game) return [{ button: 'b', label: t('Volver') }]
    /** @type {Array<{ button: import('../lib/ui/input.js').Action, label: string }>} */
    const list = []
    if (candidates && candidates.length > 0) list.push({ button: 'a', label: t('Usar esta') })
    list.push({ button: 'x', label: t('Dejar la de color') })
    if (pending.length > 1) list.push({ button: 'rb', label: t('Otro juego') })
    list.push({ button: 'b', label: t('Volver') })
    return list
  })

  $effect(() =>
    pushHandler((action) => {
      const col = focus % COLUMNS
      if (action === 'left' && col > 0) move(focus - 1)
      else if (action === 'right' && col < COLUMNS - 1) move(focus + 1)
      else if (action === 'up') move(focus - COLUMNS)
      else if (action === 'down') move(Math.min(focus + COLUMNS, (candidates?.length ?? 1) - 1))
      else if (action === 'lb') switchGame(-1)
      else if (action === 'rb') switchGame(1)
      else if (action === 'a') choose()
      else if (action === 'x') skip()
      else if (action === 'b' && saving < 0) (sound.back(), onBack())
    }),
  )
</script>

{#if !game || !platform}
  <TopBar />
  <section class="picker-done">
    <span class="picker-done-icon"><ChannelIcon id="pick" color="currentColor" size={104} /></span>
    <h1>{t('¡Listo!')}</h1>
    <p>{t('No quedan portadas por elegir. Cuando agregues juegos, búscalas de nuevo desde Opciones.')}</p>
  </section>
{:else}
  <PickerBar
    title={single ? t('Cambiar portada') : t('Elegir portada')}
    index={Math.min(gameIndex, pending.length - 1)}
    total={single ? 0 : pending.length}
    many={pending.length > 1}
  />

  <GameWall {game}>
    <p class="what">{t('Archivo')}</p>
    <p class="thing">{fileName}</p>
    <p class="ask">
      {#if single}
        {t('Elige la portada correcta, o presiona')} <PadButton name="x" size={28} /> {t('para usar la de color.')}
      {:else}
        {t('No encontré una portada segura para este archivo. ¿Es alguna de estas?')}
      {/if}
    </p>
  </GameWall>

  {#if candidates?.length === 0}
    <div class="picker-nothing">
      <h2>{loadError ? t('No pude cargar las portadas') : t('No encontré portadas parecidas')}</h2>
      <p>
        {loadError || t('Presiona X para dejarle la portada de color, o cambia el nombre del archivo y vuelve a escanear.')}
      </p>
    </div>
  {:else}
    <section class="choices" aria-label={t('Portadas parecidas')} style:--tint={platform.color}>
      <div class="shelves">
        {#if candidates === null}
          {#each { length: 8 } as _, i (i)}
            <span class="option"><span class="stand"><span class="box waiting" style:width="{box.w}px" style:height="{box.h}px"></span></span></span>
          {/each}
        {:else}
          {#each candidates as c, i (c.name)}
            <button
              class="option"
              class:focused={i === focus}
              onmouseenter={() => move(i)}
              onclick={() => (i === focus ? choose() : move(i))}
            >
              <span class="stand">
                <span class="box focus-ring" class:focused={i === focus} style:width="{box.w}px" style:height="{box.h}px">
                  {#if broken.includes(c.url)}
                    <span class="no-image">{t('Sin vista previa')}</span>
                  {:else}
                    <img src={c.url} alt={c.title} decoding="async" onerror={() => (broken = [...broken, c.url])} />
                  {/if}
                  {#if c.region}<span class="region">{c.region}</span>{/if}
                  {#if saving === i}
                    <span class="saving"><span class="picker-spinner" aria-hidden="true"></span> {t('Guardando…')}</span>
                  {/if}
                </span>
              </span>
              <span class="name">{c.title}</span>
            </button>
          {/each}
        {/if}
      </div>
    </section>
  {/if}
{/if}

<HintBar {hints} />
