<script>
  /**
   * Giving a game's file its standard name (the Redump / No-Intro names that
   * libretro uses too), from its menu (Y › Rename file…) or, from Options ›
   * Library › File names, for every game whose file doesn't have one.
   * A uses the focused name, Y types one, X keeps the name as it is (only in
   * the list) and LB/RB move to the previous or next game. Before renaming,
   * a window says what moves with it.
   */
  import { untrack } from 'svelte'
  import { fitBox } from '../lib/core/boxes.js'
  import { getPlatform, PLATFORMS } from '../lib/core/platforms.js'
  import { MAX_NAME_LENGTH, renameTarget } from '../lib/core/rename.js'
  import { listJoin, plural, t } from '../lib/i18n/i18n.svelte.js'
  import ChannelIcon from '../lib/ui/ChannelIcon.svelte'
  import GameWall from '../lib/ui/GameWall.svelte'
  import HintBar from '../lib/ui/HintBar.svelte'
  import { pushHandler } from '../lib/ui/input.js'
  import { library } from '../lib/ui/library.svelte.js'
  import PadButton from '../lib/ui/PadButton.svelte'
  import PickerBar from '../lib/ui/PickerBar.svelte'
  import { renamer } from '../lib/ui/renamer.svelte.js'
  import { sound } from '../lib/ui/sound.js'
  import TextPrompt from '../lib/ui/TextPrompt.svelte'
  import './pickers.css'

  /**
   * gameId: rename a single game (from the Y menu), whatever its name is
   * onBack: with the game's new id, if it was renamed
   * @type {{ onBack: (newId?: string) => void, onToast: (message: string) => void, gameId?: string }}
   */
  let { onBack, onToast, gameId } = $props()

  /** @typedef {import('../lib/ui/renamer.svelte.js').PreparedRename & { name: string }} Confirming */

  const COLUMNS = 4

  /** The game from its menu: its id changes when it's renamed */
  let singleId = $state(untrack(() => gameId))
  let gameIndex = $state(0)
  let focus = $state(0)
  /** null while they're being looked for */
  let suggestions = $state(/** @type {import('../lib/ui/renamer.svelte.js').NameSuggestion[] | null} */ (null))
  let loadError = $state('')
  /** The keyboard is open */
  let typing = $state(false)
  /** The window before renaming */
  /** @type {Confirming | null} */
  let confirming = $state(null)
  /** 'prepare' while asking the USB drive what would move, 'rename' while renaming */
  let busy = $state('')
  /** Images that didn't load */
  /** @type {string[]} */
  let broken = $state([])

  const single = $derived(gameId !== undefined)
  const pending = $derived(
    single ? [library.byId.get(/** @type {string} */ (singleId))].filter((g) => g !== undefined) : renamer.pending,
  )
  const game = $derived(pending[Math.min(gameIndex, pending.length - 1)])
  const currentId = $derived(game?.id)
  const platform = $derived(game ? getPlatform(game.system) : null)
  const target = $derived(game ? renameTarget(game) : null)
  const folder = $derived(target?.kind === 'folder')
  /** The suggestions and, last, "Type the name…" */
  const cards = $derived(suggestions === null ? 0 : suggestions.length + 1)
  const onTypeCard = $derived(suggestions !== null && focus === suggestions.length)
  const searching = $derived(!single && renamer.reviewing !== null)
  /** Not one console's list could be read (without internet) */
  const allFailed = $derived(
    renamer.reviewFailed.length > 0 &&
      renamer.reviewFailed.length >= PLATFORMS.filter((p) => library.gamesFor(p.id).length > 0).length,
  )

  /** How a name looks on the USB drive: with its extension, or as a folder */
  function shown(/** @type {string} */ name) {
    return target?.kind === 'file' ? `${name}${target.extension}` : name
  }

  // The list in Options is looked up again every time (you may have added games)
  if (!untrack(() => single)) renamer.findReview()

  // When the game changes, look for its names (by id: the library changes
  // when one is renamed, and that's no reason to search again)
  $effect(() => {
    if (!currentId) return
    const current = untrack(() => game)
    if (!current) return
    suggestions = null
    loadError = ''
    focus = 0
    let cancelled = false
    renamer
      .suggestionsFor(current)
      .then((list) => !cancelled && (suggestions = list))
      .catch((e) => {
        if (cancelled) return
        suggestions = []
        loadError = e instanceof Error ? e.message : t('No se pudieron cargar los nombres.')
      })
    return () => (cancelled = true)
  })

  /** The size of a suggestion's box: whole, with its console's shape */
  const box = $derived(fitBox(platform?.coverAspect ?? 0.71, 236, 282))

  /** @type {HTMLElement | undefined} */
  let grid = $state()
  // A third shelf scrolls: the focused one stays in view
  $effect(() => {
    focus
    grid?.querySelector('.option.focused')?.scrollIntoView({ block: 'nearest' })
  })

  /** @param {number} next */
  function move(next) {
    if (next < 0 || next >= cards || next === focus) return
    focus = next
    sound.move()
  }

  /** @param {number} delta */
  function switchGame(delta) {
    const next = Math.min(gameIndex, pending.length - 1) + delta
    if (busy || next < 0 || next >= pending.length) return
    gameIndex = next
    sound.move()
  }

  function choose() {
    if (!suggestions || busy) return
    const suggestion = suggestions[focus]
    if (suggestion) prepare(suggestion.name)
    else type()
  }

  function type() {
    if (!game || busy) return
    sound.select()
    typing = true
  }

  /** What would move with the new name: the window to confirm @param {string} name */
  async function prepare(name) {
    if (!game || busy) return
    const current = game
    busy = 'prepare'
    sound.select()
    try {
      confirming = { ...(await renamer.prepare(current, name)), name: name.trim() }
    } catch (e) {
      sound.error()
      onToast(e instanceof Error ? e.message : t('No se pudo renombrar.'))
    } finally {
      busy = ''
    }
  }

  async function rename() {
    if (!game || !confirming || busy) return
    const current = game
    const { plan, name } = confirming
    busy = 'rename'
    try {
      const result = await renamer.rename(current, plan)
      sound.favorite()
      onToast(
        result.failed > 0
          ? t('Renombrado: {name}. Algo no se pudo mover: mira el registro en Opciones › Revisión.', { name: shown(name) })
          : t('Renombrado: {name}', { name: shown(name) }),
      )
      confirming = null
      if (single) {
        singleId = result.id
        onBack(result.id)
      }
      // Otherwise, the game leaves the list: the next one stays in the same position
    } catch (e) {
      sound.error()
      onToast(e instanceof Error ? e.message : t('No se pudo renombrar.'))
    } finally {
      busy = ''
    }
  }

  function keep() {
    if (single || !game || busy) return
    renamer.skip(game)
    sound.back()
    onToast(t('{game} queda con el nombre que tiene', { game: game.name }))
  }

  /** What moves with the name, for the window */
  const moving = $derived.by(() => {
    if (!confirming) return []
    const { preview, collections } = confirming
    const list = [t('Lo tuyo en Relix: tiempo de juego, favoritos y portada')]
    if (preview.media > 0) list.push(plural(preview.media, 'imagen de ES-DE', 'imágenes de ES-DE'))
    if (preview.gamelist > 0) list.push(t('Su ficha en gamelist.xml'))
    if (preview.saves > 0) list.push(plural(preview.saves, 'partida de RetroArch', 'partidas de RetroArch'))
    if (collections > 0) list.push(plural(collections, 'colección', 'colecciones'))
    return list
  })

  /** @type {Array<{ button: import('../lib/ui/input.js').Action, label: string }>} */
  const hints = $derived.by(() => {
    if (!game) return [{ button: 'b', label: t('Volver') }]
    /** @type {Array<{ button: import('../lib/ui/input.js').Action, label: string }>} */
    const list = []
    if (suggestions !== null) list.push({ button: 'a', label: onTypeCard ? t('Escribir') : t('Usar este') })
    if (!onTypeCard) list.push({ button: 'y', label: t('Escribir') })
    if (!single) list.push({ button: 'x', label: t('Dejar como está') })
    if (pending.length > 1) list.push({ button: 'rb', label: t('Otro juego') })
    list.push({ button: 'b', label: t('Volver') })
    return list
  })

  $effect(() => {
    if (typing || confirming) return // the keyboard or the window has the controller
    return pushHandler((action) => {
      const col = focus % COLUMNS
      if (action === 'left' && col > 0) move(focus - 1)
      else if (action === 'right' && col < COLUMNS - 1) move(focus + 1)
      else if (action === 'up') move(focus - COLUMNS)
      else if (action === 'down') move(Math.min(focus + COLUMNS, cards - 1))
      else if (action === 'lb') switchGame(-1)
      else if (action === 'rb') switchGame(1)
      else if (action === 'a') choose()
      else if (action === 'y') type()
      else if (action === 'x') keep()
      else if (action === 'b' && !busy) (sound.back(), onBack())
    })
  })

  $effect(() => {
    if (!confirming) return
    return pushHandler((action) => {
      if (action === 'a') rename()
      else if (action === 'b' && !busy) (sound.back(), (confirming = null))
    })
  })
</script>

<PickerBar
  title={single ? t('Renombrar archivo') : t('Nombres de archivo')}
  index={Math.min(gameIndex, pending.length - 1)}
  total={single || searching ? 0 : pending.length}
  many={pending.length > 1 && !searching}
/>

{#if searching}
  <section class="picker-done">
    <span class="picker-done-icon"><span class="picker-spinner big" aria-hidden="true"></span></span>
    <h1>{t('Revisando nombres…')}</h1>
    <p>
      {t('Comparo cada archivo con los nombres estándar de libretro: {n} de {total} consolas.', {
        n: renamer.reviewing?.done ?? 0,
        total: renamer.reviewing?.total ?? 0,
      })}
    </p>
  </section>
{:else if !game || !platform || !target}
  <section class="picker-done">
    <span class="picker-done-icon"><ChannelIcon id="rename" color="currentColor" size={104} /></span>
    <h1>{!single && allFailed ? t('No pude revisar') : t('¡Listo!')}</h1>
    {#if single || !allFailed}
      <p>
        {single
          ? t('Ese juego ya no está en la biblioteca.')
          : t('No quedan archivos por renombrar: los demás ya tienen su nombre estándar o no aparecen en las listas de libretro.')}
      </p>
    {/if}
    {#if !single && renamer.reviewFailed.length > 0}
      <p class="small">
        {t('No pude leer las listas de {consoles}: revisa la conexión a internet y vuelve a entrar.', {
          consoles: listJoin(renamer.reviewFailed.map((id) => getPlatform(id)?.shortName ?? id)),
        })}
      </p>
    {/if}
  </section>
{:else}
  <GameWall {game}>
    <p class="what">{folder ? t('Carpeta') : t('Archivo')}</p>
    <p class="thing">{shown(target.name)}</p>
    <p class="what">{t('Nuevo nombre')}</p>
    <p class="thing new">{suggestions?.[focus] ? shown(suggestions[focus].name) : t('El que escribas')}</p>
    <p class="ask">
      {#if single}
        {t('Elige su nombre estándar o presiona')} <PadButton name="y" size={28} /> {t('para escribirlo.')}
      {:else}
        {t('Este archivo no tiene su nombre estándar. ¿Es alguno de estos?')}
      {/if}
    </p>
  </GameWall>

  {#if suggestions?.length === 0}
    <div class="picker-nothing">
      <h2>{loadError ? t('No pude cargar los nombres') : t('No encontré su nombre estándar')}</h2>
      <p>
        {loadError || t('Puede ser un juego casero, un hack o una traducción. Si sabes cómo se llama, escríbelo.')}
      </p>
      <button class="write focus-ring focused" onclick={type}>
        <ChannelIcon id="rename" color="currentColor" size={44} />
        {t('Escribir el nombre…')}
      </button>
    </div>
  {:else}
    <section class="choices" aria-label={t('Nombres estándar')} style:--tint={platform.color} bind:this={grid}>
      <div class="shelves">
        {#if suggestions === null}
          {#each { length: 8 } as _, i (i)}
            <span class="option"><span class="stand"><span class="box waiting" style:width="{box.w}px" style:height="{box.h}px"></span></span></span>
          {/each}
        {:else}
          {#each suggestions as s, i (s.name)}
            <button
              class="option"
              class:focused={i === focus}
              onmouseenter={() => move(i)}
              onclick={() => (i === focus ? choose() : move(i))}
            >
              <span class="stand">
                <span class="box focus-ring" class:focused={i === focus} style:width="{box.w}px" style:height="{box.h}px">
                  {#if broken.includes(s.url)}
                    <span class="no-image">{t('Sin vista previa')}</span>
                  {:else}
                    <img src={s.url} alt={s.title} decoding="async" onerror={() => (broken = [...broken, s.url])} />
                  {/if}
                  {#if s.region}<span class="region">{s.region}</span>{/if}
                  {#if busy === 'prepare' && i === focus}
                    <span class="saving"><span class="picker-spinner" aria-hidden="true"></span></span>
                  {/if}
                </span>
              </span>
              <span class="name">{s.name}</span>
            </button>
          {/each}
          <button
            class="option"
            class:focused={onTypeCard}
            onmouseenter={() => move(suggestions?.length ?? 0)}
            onclick={() => (onTypeCard ? type() : move(suggestions?.length ?? 0))}
          >
            <span class="stand">
              <span class="box own focus-ring" class:focused={onTypeCard} style:width="{box.w}px" style:height="{box.h}px">
                <ChannelIcon id="rename" color="currentColor" size={78} />
              </span>
            </span>
            <span class="name">{t('Escribir el nombre…')}</span>
          </button>
        {/if}
      </div>
    </section>
  {/if}
{/if}

{#if confirming && target}
  {@const files = confirming.plan.files.length}
  <div class="backdrop">
    <section class="confirm" aria-label={folder ? t('¿Renombrar la carpeta?') : t('¿Renombrar el archivo?')}>
      <h2>{folder ? t('¿Renombrar la carpeta?') : t('¿Renombrar el archivo?')}</h2>
      <dl>
        <dt>{t('Ahora')}</dt>
        <dd>{shown(target.name)}</dd>
        <dt>{t('Queda')}</dt>
        <dd class="new">{shown(confirming.name)}</dd>
      </dl>
      {#if files > 1}
        <p class="note">{t('Y sus {n} discos, cada uno con su número.', { n: files })}</p>
      {/if}
      <h3>{t('Se mueve con el nombre')}</h3>
      <ul class="moving">
        {#each moving as line (line)}<li>{line}</li>{/each}
      </ul>
      {#if confirming.retroarch && !confirming.preview.savesFolder}
        <p class="warn">
          {t('Las partidas de RetroArch no están en el USB, así que no puedo moverlas: si tienes alguna de este juego, RetroArch no la encontrará con el nombre nuevo.')}
        </p>
      {/if}
      {#if busy === 'rename'}
        <p class="working"><span class="picker-spinner" aria-hidden="true"></span> {t('Renombrando…')}</p>
      {/if}
    </section>

    <HintBar
      surface
      hints={[
        { button: 'a', label: t('Renombrar') },
        { button: 'b', label: t('Cancelar') },
      ]}
    />
  </div>
{/if}

{#if typing && game}
  {@const current = game}
  <TextPrompt
    file
    title={folder ? t('Nombre de la carpeta') : t('Nombre del archivo')}
    placeholder={t('Por ejemplo: Kingdom Hearts II (USA)')}
    initial={suggestions?.[focus]?.name ?? target?.name ?? ''}
    maxLength={MAX_NAME_LENGTH}
    check={(value) => renamer.check(current, value)}
    onSubmit={(value) => {
      typing = false
      prepare(value)
    }}
    onCancel={() => (typing = false)}
  />
{/if}

<HintBar {hints} />

<style>
  .thing.new {
    box-shadow: inset 0 0 0 4px var(--pop);
  }
  .write {
    display: flex;
    align-items: center;
    gap: 18px;
    margin-top: 40px;
    padding: 16px 32px 16px 24px;
    border-radius: 22px;
    background: var(--cloud);
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 30px;
    line-height: 1.1;
  }

  /* ── Confirm ─────────────────────────── */
  .backdrop {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: rgb(var(--shadow) / 0.5);
    z-index: 12;
    animation: fade 160ms ease both;
  }
  .confirm {
    width: 960px;
    padding: 46px 56px 50px;
    border-radius: 36px;
    background: var(--cloud);
    box-shadow: 0 40px 80px -40px rgb(var(--shadow) / 0.7);
    animation: pop 260ms var(--spring) both;
  }
  .confirm h2 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 48px;
    line-height: 1.1;
  }
  dl {
    display: grid;
    grid-template-columns: 116px 1fr;
    align-items: baseline;
    gap: 14px 12px;
    margin: 22px 0 0;
  }
  dt {
    font-weight: 700;
    font-size: 25px;
    color: var(--ink-soft);
  }
  dd {
    margin: 0;
    padding: 9px 16px 10px;
    border-radius: 12px;
    background: var(--sky);
    font-size: 25px;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  dd.new {
    font-weight: 700;
    box-shadow: inset 0 0 0 4px var(--pop);
  }
  .note {
    margin: 12px 0 0 128px;
    font-size: 23px;
    color: var(--ink-soft);
  }
  .confirm h3 {
    margin: 34px 0 0;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 29px;
    line-height: 1.1;
  }
  .moving {
    display: grid;
    gap: 6px;
    list-style: none;
    margin: 12px 0 0;
    padding: 0;
    font-size: 25px;
    line-height: 1.3;
  }
  .moving li::before {
    content: '✓';
    margin-right: 14px;
    font-weight: 800;
    color: var(--ok-ink);
  }
  .warn {
    margin: 26px 0 0;
    padding: 16px 22px 18px;
    border-radius: 18px;
    background: var(--sun);
    font-size: 24px;
    line-height: 1.4;
  }
  .working {
    display: flex;
    align-items: center;
    gap: 14px;
    margin: 24px 0 0;
    font-weight: 700;
    font-size: 24px;
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @keyframes pop {
    from {
      transform: scale(0.92);
    }
  }
</style>
