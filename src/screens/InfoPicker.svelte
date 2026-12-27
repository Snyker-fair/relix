<script>
  /**
   * A game's information from Wikipedia: its description, year, genre, developer
   * and publisher, written in ES-DE's gamelist.xml (nothing already there is
   * replaced). From its menu (Y › Find info…) for one game, or from Options ›
   * Library › Game info: first every console is gone through and the sure
   * matches are saved, then this shows the games where it wasn't sure.
   * A saves the focused one, X leaves the game without information (only in the
   * list) and LB/RB move to the previous or next game.
   */
  import { untrack } from 'svelte'
  import { INFO_FIELD_NAMES, missingInfo } from '../lib/core/gameInfo.js'
  import { getPlatform } from '../lib/core/platforms.js'
  import { listJoin, plural, t, tn } from '../lib/i18n/i18n.svelte.js'
  import ChannelIcon from '../lib/ui/ChannelIcon.svelte'
  import { gameInfo } from '../lib/ui/gameInfo.svelte.js'
  import GameWall from '../lib/ui/GameWall.svelte'
  import HintBar from '../lib/ui/HintBar.svelte'
  import { pushHandler } from '../lib/ui/input.js'
  import { library } from '../lib/ui/library.svelte.js'
  import PickerBar from '../lib/ui/PickerBar.svelte'
  import { sound } from '../lib/ui/sound.js'
  import './pickers.css'

  /**
   * gameId: a single game (from the Y menu)
   * @type {{ onBack: () => void, onToast: (message: string) => void, gameId?: string }}
   */
  let { onBack, onToast, gameId } = $props()

  /** @typedef {import('../lib/core/gameInfo.js').InfoCandidate} InfoCandidate */

  let gameIndex = $state(0)
  let focus = $state(0)
  /** null while they're being looked for */
  let candidates = $state(/** @type {InfoCandidate[] | null} */ (null))
  /** @type {InfoCandidate | null} */
  let sure = $state(null)
  let loadError = $state('')
  let saving = $state(false)

  const single = $derived(gameId !== undefined)
  const pending = $derived(
    single ? [library.byId.get(/** @type {string} */ (gameId))].filter((g) => g !== undefined) : gameInfo.pending,
  )
  const game = $derived(pending[Math.min(gameIndex, pending.length - 1)])
  const currentId = $derived(game?.id)
  const platform = $derived(game ? getPlatform(game.system) : null)
  const missing = $derived(game ? missingInfo(game) : [])
  const focused = $derived(candidates?.[focus] ?? null)
  const searching = $derived(!single && gameInfo.finding !== null)

  // The list in Options goes through the consoles every time (you may have added games)
  if (!untrack(() => single)) {
    gameInfo.findAll().then((result) => {
      if (!result) return
      if (result.saved > 0) sound.favorite()
      onToast(
        result.failed.length > 0 && result.saved === 0 && result.unsure === 0
          ? t('No pude conectar con Wikipedia. Revisa la conexión a internet de la consola.')
          : t('Guardé la información de {saved}. Quedan {unsure} por elegir.', {
              saved: plural(result.saved, 'juego', 'juegos'),
              unsure: result.unsure,
            }),
      )
    })
  }

  // When the game changes, look for it (by id: the library changes when
  // something is saved, and that's no reason to search again)
  $effect(() => {
    if (!currentId) return
    const current = untrack(() => game)
    if (!current) return
    candidates = null
    sure = null
    loadError = ''
    focus = 0
    let cancelled = false
    gameInfo
      .candidatesFor(current)
      .then((found) => {
        if (cancelled) return
        candidates = found.candidates
        sure = found.match
      })
      .catch((e) => {
        if (cancelled) return
        candidates = []
        loadError = e instanceof Error ? e.message : t('No pude conectar con Wikipedia. Revisa la conexión a internet de la consola.')
      })
    return () => (cancelled = true)
  })

  /** @param {number} next */
  function move(next) {
    if (!candidates || next < 0 || next >= candidates.length || next === focus) return
    focus = next
    sound.move()
  }

  /** @param {number} delta */
  function switchGame(delta) {
    const next = Math.min(gameIndex, pending.length - 1) + delta
    if (saving || next < 0 || next >= pending.length) return
    gameIndex = next
    sound.move()
  }

  async function choose() {
    const candidate = focused
    if (!game || !candidate || saving) return
    const current = game
    saving = true
    sound.select()
    try {
      const added = await gameInfo.save(current, candidate)
      sound.favorite()
      onToast(
        added
          ? t('Información guardada: {game}', { game: candidate.title || current.name })
          : t('{game} ya tenía todo lo que trae Wikipedia', { game: current.name }),
      )
      if (single) onBack()
      // Otherwise, the game leaves the list: the next one stays in the same position
    } catch (e) {
      sound.error()
      onToast(e instanceof Error ? e.message : t('No se pudo guardar.'))
    } finally {
      saving = false
    }
  }

  function skip() {
    if (single || !game || saving) return
    gameInfo.skip(game)
    sound.back()
    onToast(t('{game} queda sin información', { game: game.name }))
  }

  /** The focused candidate's data: what kind of game it is, who made it and when */
  const facts = $derived.by(() => {
    if (!focused) return ''
    const info = focused.info
    return [info.genre ?? '', info.developer ?? '', focused.year ? String(focused.year) : ''].filter(Boolean).join(', ')
  })

  /** @type {Array<{ button: import('../lib/ui/input.js').Action, label: string }>} */
  const hints = $derived.by(() => {
    if (!game || searching) return [{ button: 'b', label: t('Volver') }]
    /** @type {Array<{ button: import('../lib/ui/input.js').Action, label: string }>} */
    const list = []
    if (candidates && candidates.length > 0) list.push({ button: 'a', label: t('Guardar') })
    if (!single) list.push({ button: 'x', label: t('Dejar sin información') })
    if (pending.length > 1) list.push({ button: 'rb', label: t('Otro juego') })
    list.push({ button: 'b', label: t('Volver') })
    return list
  })

  $effect(() =>
    pushHandler((action) => {
      if (action === 'up') move(focus - 1)
      else if (action === 'down') move(focus + 1)
      else if (action === 'lb') switchGame(-1)
      else if (action === 'rb') switchGame(1)
      else if (action === 'a') choose()
      else if (action === 'x') skip()
      else if (action === 'b' && !saving) (sound.back(), onBack())
    }),
  )
</script>

<PickerBar
  title={single ? t('Información del juego') : t('Información de los juegos')}
  index={Math.min(gameIndex, pending.length - 1)}
  total={single || searching ? 0 : pending.length}
  many={pending.length > 1 && !searching}
/>

{#if searching}
  <section class="picker-done">
    <span class="picker-done-icon"><span class="picker-spinner big" aria-hidden="true"></span></span>
    <h1>{t('Buscando información…')}</h1>
    <p>
      {gameInfo.finding?.console
        ? t('Comparo tus juegos con Wikidata: {console} ({n} de {total} consolas).', {
            console: gameInfo.finding.console,
            n: (gameInfo.finding?.done ?? 0) + 1,
            total: gameInfo.finding?.total ?? 0,
          })
        : t('Comparo tus juegos con Wikidata.')}
    </p>
    <p class="small">{t('Lo que encuentre seguro se guarda solo; después eliges los demás.')}</p>
  </section>
{:else if !game || !platform}
  {@const result = gameInfo.result}
  <section class="picker-done">
    <span class="picker-done-icon"><ChannelIcon id="info" color="currentColor" size={104} /></span>
    <h1>{t('¡Listo!')}</h1>
    {#if single}
      <p>{t('Ese juego ya no está en la biblioteca.')}</p>
    {:else if result}
      <p>
        {result.saved > 0
          ? t('Guardé la información de {saved} en sus gamelist.xml.', { saved: plural(result.saved, 'juego', 'juegos') })
          : t('No había información nueva que guardar.')}
      </p>
      {#if result.notFound > 0}
        <p class="small">
          {tn(
            result.notFound,
            '{n} juego no está en Wikidata con ese nombre: búscalo con Y › Buscar información…',
            '{n} juegos no están en Wikidata con ese nombre: búscalos uno por uno con Y › Buscar información…',
          )}
        </p>
      {/if}
      {#if result.failed.length > 0}
        <p class="small">
          {t('No pude buscar en {consoles}: revisa la conexión a internet y vuelve a entrar.', {
            consoles: listJoin(gameInfo.consoleNames(result.failed)),
          })}
        </p>
      {/if}
    {/if}
  </section>
{:else}
  <GameWall {game}>
    {#if missing.length > 0}
      <p class="what">{t('Le falta')}</p>
      <p class="missing">{listJoin(missing.map((field, i) => (i > 0 ? t(INFO_FIELD_NAMES[field]).toLowerCase() : t(INFO_FIELD_NAMES[field]))))}</p>
    {/if}
    <p class="what">{t('Archivo')}</p>
    <p class="thing">{game.path.split('/').pop()}</p>
    <p class="ask">
      {#if sure}
        {t('Encontré este juego en Wikipedia. Solo se agrega lo que le falta: no se reemplaza nada.')}
      {:else if single}
        {t('Elige cuál es. Solo se agrega lo que le falta: no se reemplaza nada.')}
      {:else}
        {t('No estuve seguro de cuál es este juego. ¿Es alguno de estos?')}
      {/if}
    </p>
  </GameWall>

  {#if candidates?.length === 0}
    <div class="picker-nothing">
      <h2>{loadError ? t('No pude buscar') : t('No encontré este juego')}</h2>
      <p>
        {loadError || t('Puede ser un juego casero, un hack o una traducción, o tener otro nombre en Wikipedia.')}
      </p>
    </div>
  {:else}
    <section class="results" aria-label={t('Resultados de Wikipedia')}>
      {#if candidates === null}
        {#each { length: 4 } as _, i (i)}
          <div class="row waiting"><span></span><span></span></div>
        {/each}
        <p class="wait">{t('Buscando en Wikipedia…')}</p>
      {:else}
        {#each candidates as c, i (c.id)}
          <button
            class="row focus-ring"
            class:focused={i === focus}
            onmouseenter={() => move(i)}
            onclick={() => (i === focus ? choose() : move(i))}
          >
            <strong>{c.title || c.id}</strong>
            <span class="meta">
              {#if c.id === sure?.id}<b>{t('Coincide')}</b>{/if}
              {c.summary || (c.year ?? '')}
            </span>
            {#if saving && i === focus}<span class="picker-spinner" aria-hidden="true"></span>{/if}
          </button>
        {/each}
      {/if}
    </section>
  {/if}

  {#if focused}
    <!-- What would be added, as it reads in the encyclopedia -->
    <section class="article" aria-label={focused.title}>
      <h2>{focused.title || focused.id}</h2>
      {#if facts}<p class="facts">{facts}</p>{/if}
      {#if focused.info.desc}
        <p class="desc">{focused.info.desc}</p>
      {:else}
        <p class="desc empty">{t('Sin artículo en Wikipedia: solo los datos de Wikidata (año, género…).')}</p>
      {/if}
    </section>
  {/if}
{/if}

<HintBar {hints} />

<style>
  .missing {
    margin: 2px 0 0;
    font-weight: 700;
    font-size: 27px;
    line-height: 1.3;
  }

  /* ── The results: flat rows; the focused one, a card ── */
  .results {
    position: absolute;
    left: 736px;
    top: 160px;
    width: 460px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .row {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 14px 20px 16px 16px;
    border-radius: 20px;
    text-align: left;
  }
  .row + .row::before {
    content: '';
    position: absolute;
    left: 16px;
    right: 16px;
    top: -8px;
    height: 2px;
    background: var(--sky-deep);
  }
  .row.focused::before,
  .row.focused + .row::before {
    opacity: 0;
  }
  .row.focus-ring.focused {
    background: var(--cloud);
    transform: none;
    box-shadow:
      0 0 0 5px var(--ring-gap),
      0 0 0 11px var(--pop);
  }
  .row strong {
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 28px;
    line-height: 1.12;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .meta {
    display: block;
    font-size: 23px;
    line-height: 1.3;
    color: var(--ink-soft);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .meta b {
    margin-right: 8px;
    padding: 1px 12px 3px;
    border-radius: 999px;
    background: var(--ok-bg);
    color: var(--ok-ink);
    font-weight: 700;
    font-size: 21px;
  }
  .row .picker-spinner {
    position: absolute;
    right: 20px;
    top: 50%;
    margin-top: -14px;
  }
  .row.waiting {
    gap: 12px;
    height: 88px;
    justify-content: center;
  }
  .row.waiting span {
    width: 70%;
    height: 22px;
    border-radius: 999px;
    background: var(--sky-deep);
    animation: picker-pulse 900ms ease-in-out infinite alternate;
  }
  .row.waiting span + span {
    width: 40%;
    height: 16px;
  }
  .wait {
    margin: 4px 16px 0;
    font-size: 24px;
    color: var(--ink-soft);
  }

  /* ── The focused one ── */
  .article {
    position: absolute;
    left: 1252px;
    right: 112px;
    top: 172px;
    bottom: 116px;
    display: flex;
    flex-direction: column;
  }
  .article h2 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 40px;
    line-height: 1.05;
    text-wrap: balance;
  }
  .facts {
    margin: 8px 0 0;
    font-weight: 700;
    font-size: 24px;
    line-height: 1.3;
    color: var(--ink-soft);
  }
  .desc {
    margin: 18px 0 0;
    font-size: 25px;
    line-height: 1.45;
    white-space: pre-line;
    display: -webkit-box;
    -webkit-line-clamp: 17;
    line-clamp: 17;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .desc.empty {
    color: var(--ink-soft);
  }
</style>
