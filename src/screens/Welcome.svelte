<script>
  /**
   * First run: a short tour of what Relix needs. Six screens
   * (hi, Relix as App, your USB drive, emulators, covers, buttons). It shows once
   * and can be seen again from Options › Checkup. Relix as App goes first: Dev Home
   * installs it as Game, and as Game the Xbox closes it every time a game opens.
   *
   * The shelf on the left is the progress: each step puts its piece on the board.
   *
   *   A  next / the focused option    B  previous screen    ≡  skip
   *   ↑ ↓  choose (consoles in Emulators, "Search now" in Covers)
   *   Y  (on the greeting) switches between Spanish and English
   */
  import { untrack } from 'svelte'
  import { standBoxes } from '../lib/core/boxes.js'
  import { DEVSTORE_LABEL } from '../lib/core/guides.js'
  import { gamePlatform, getPlatform, PLATFORMS } from '../lib/core/platforms.js'
  import ChannelIcon from '../lib/ui/ChannelIcon.svelte'
  import { RELIX } from '../lib/ui/channels.js'
  import CoverArt from '../lib/ui/CoverArt.svelte'
  import { covers } from '../lib/ui/covers.svelte.js'
  import { coverSummary, plural } from '../lib/ui/format.js'
  import HintBar from '../lib/ui/HintBar.svelte'
  import { pushHandler } from '../lib/ui/input.js'
  import { library } from '../lib/ui/library.svelte.js'
  import Logo from '../lib/ui/Logo.svelte'
  import PadButton from '../lib/ui/PadButton.svelte'
  import { settings } from '../lib/ui/settings.svelte.js'
  import { shelf } from '../lib/ui/shelf.svelte.js'
  import { sound } from '../lib/ui/sound.js'
  import { systemStatus } from '../lib/ui/systemStatus.svelte.js'
  import TopBar from '../lib/ui/TopBar.svelte'
  import WallColumn from '../lib/ui/WallColumn.svelte'
  import { LANGUAGE_NAMES } from '../lib/core/language.js'
  import { i18n, t } from '../lib/i18n/i18n.svelte.js'

  /**
   * @type {{
   *   initialStep?: number,
   *   initialRow?: string,
   *   onGuide: (systemId: string, from: { step: number, row: string }) => void,
   *   onDone: () => void,
   *   onToast: (message: string) => void,
   * }}
   *   initialRow: when coming back from a guide, the console that had the focus
   */
  let { initialStep = 0, initialRow, onGuide, onDone, onToast } = $props()

  const STEPS = ['hello', 'apptype', 'usb', 'emulators', 'covers', 'buttons']
  /** The piece each step puts on the shelf (the greeting, the gem) @type {Record<string, string>} */
  const PIECES = { apptype: 'swap', usb: 'usb', emulators: 'play', covers: 'cover', buttons: 'gamepad' }
  // svelte-ignore state_referenced_locally
  let step = $state(Math.min(Math.max(0, initialStep), STEPS.length - 1))
  const stepId = $derived(STEPS[step])

  // If the system hasn't been checked yet (or the checkup is old), it's checked now
  $effect(() => {
    untrack(() => {
      if (!systemStatus.running && Date.now() - systemStatus.checkedAt > 20_000) systemStatus.run()
    })
  })

  /** @typedef {import('../lib/core/systemCheck.js').CheckState} CheckState */
  /** @type {Record<CheckState, number>} the worst first; a new version is only a notice */
  const STATE_ORDER = { error: 0, warn: 1, info: 2, update: 2, ok: 3 }
  /** @type {Record<CheckState, string>} */
  const MARKS = { ok: '✓', warn: '!', error: '✗', info: 'i', update: '↑' }
  const checkById = $derived(new Map(systemStatus.checks.map((c) => [c.id, c])))

  // ── Relix as App (the checkup says it from the memory the Xbox will give it) ──
  const appCheck = $derived(checkById.get('apptype'))
  /** Still finding out; with an older shell (or off the Xbox) there's no answer: the steps show anyway */
  const appChecking = $derived(!appCheck && systemStatus.running)

  // ── Your USB drive ──
  const usbChecks = $derived(systemStatus.checks.filter((c) => ['usb', 'write', 'space', 'folders'].includes(c.id)))
  const withGames = $derived(PLATFORMS.filter((p) => library.gamesFor(p.id).length > 0))
  const exampleFolders = ['psx', 'ps2', 'gc']

  // ── Emulators: the consoles with games, the ones with something pending first ──
  const MAX_CONSOLES = 5
  const consoleRows = $derived(
    systemStatus.consoles
      .filter((c) => c.games.length > 0)
      .map(({ platform, emulator, games }) => {
        const emu = checkById.get(`emu:${platform.id}`)
        const bios = checkById.get(`bios:${platform.id}`)
        const worst = Math.min(STATE_ORDER[emu?.state ?? 'info'], STATE_ORDER[bios?.state ?? 'ok'])
        return { platform, emulator, games: games.length, emu, bios, worst }
      })
      .sort((a, b) => a.worst - b.worst),
  )
  const shownConsoles = $derived(consoleRows.slice(0, MAX_CONSOLES))

  // ── Covers ──
  const coverTotals = $derived(
    PLATFORMS.reduce(
      (sum, p) => {
        const count = library.coverCount(p.id)
        return { withCover: sum.withCover + count.withCover, total: sum.total + count.total }
      },
      { withCover: 0, total: 0 },
    ),
  )
  const missingCovers = $derived(coverTotals.total - coverTotals.withCover)
  /** Covers or background screenshots are missing */
  const needsSearch = $derived(PLATFORMS.some((p) => covers.needsSearch(p.id)))
  /** One game from each console: their covers show up here while they're found */
  const coverShelf = $derived.by(() => {
    const games = withGames.flatMap((p) => shelf.best(library.gamesFor(p.id), 1)).slice(0, 7)
    const sizes = standBoxes(games.map((g) => gamePlatform(g)), { width: 1056, height: 236, gap: 26, min: 5, max: 7 })
    return sizes.map((size, i) => ({ game: games[i], ...size }))
  })
  /** What this screen's search left */
  let coverDone = $state('')
  const searching = $derived(covers.all !== null)

  // What can be focused on each screen; the main button goes last
  const items = $derived(
    stepId === 'emulators'
      ? [...shownConsoles.map((c) => c.platform.id), 'next']
      : stepId === 'covers' && needsSearch && !coverDone && !searching
        ? ['search', 'next']
        : ['next'],
  )
  /** On reaching a screen the focus goes to the main button (except "Search now") */
  function defaultIndex(/** @type {string | undefined} */ row) {
    if (row) {
      const i = items.indexOf(row)
      if (i >= 0) return i
    }
    return items[0] === 'search' ? 0 : items.length - 1
  }
  let index = $state(defaultIndex(untrack(() => initialRow)))
  const focusedItem = $derived(items[Math.min(index, items.length - 1)])

  // If the list changes (the checkup finishes, the search ends), the focus isn't lost
  $effect.pre(() => {
    const length = items.length
    untrack(() => {
      if (index >= length) index = length - 1
    })
  })

  /** @param {number} next */
  function goTo(next) {
    if (next < 0 || next >= STEPS.length) return
    step = next
    index = defaultIndex(undefined)
    sound.move()
  }

  function finish() {
    sound.favorite()
    onDone()
  }

  async function searchCovers() {
    if (searching) return
    sound.select()
    // The search keeps going even if you move to the next screen; the focus moves to "Next"
    try {
      const result = await covers.findAll()
      coverDone = coverSummary(t('Listo'), result)
      if (stepId !== 'covers') onToast(coverDone)
    } catch (e) {
      sound.error()
      onToast(e instanceof Error ? e.message : t('No se pudieron buscar las portadas.'))
    }
  }

  function activate() {
    const item = focusedItem
    if (item === 'next') {
      if (step === STEPS.length - 1) finish()
      else (sound.select(), goTo(step + 1))
    } else if (item === 'search') {
      searchCovers()
    } else if (getPlatform(item)) {
      sound.select()
      onGuide(item, { step, row: item })
    }
  }

  /** @param {number} next */
  function move(next) {
    if (next < 0 || next >= items.length || next === index) return
    index = next
    sound.move()
  }

  $effect(() =>
    pushHandler((action) => {
      if (action === 'up') move(index - 1)
      else if (action === 'down') move(index + 1)
      else if (action === 'a') activate()
      else if (action === 'b') step > 0 ? (sound.back(), goTo(step - 1)) : sound.error()
      else if (action === 'start') finish()
      // On the greeting, Y switches language: the first thing someone who can't read the one shown needs
      else if (action === 'y' && stepId === 'hello') (sound.select(), settings.switchLanguage())
    }),
  )

  /** The language Y leads to on the greeting, written in that language */
  const otherLanguage = $derived(LANGUAGE_NAMES[i18n.current === 'es' ? 'en' : 'es'])

  const titles = $derived(
    /** @type {Record<string, { left: string, right: string }>} */ ({
      hello: { left: t('¡Hola!'), right: t('Cinco pasos cortos') },
      apptype: { left: t('Relix como App'), right: t('Cómo está ahora') },
      usb: { left: t('Tu USB'), right: t('Lo que hay en él') },
      emulators: { left: t('Emuladores'), right: t('Lo que necesita cada consola') },
      covers: { left: t('Portadas'), right: t('Las que ya tienes') },
      buttons: { left: t('Los botones'), right: t('Qué hace cada uno') },
    })[stepId],
  )
  const primaryLabel = $derived(step === 0 ? t('Empezar') : step === STEPS.length - 1 ? t('¡A jugar!') : t('Siguiente'))
  const hintA = $derived(
    focusedItem === 'next' ? primaryLabel : focusedItem === 'search' ? t('Buscar portadas') : t('Ver guía'),
  )

  // On the left the ones for what has the focus; on the right the ones to get around
  const BUTTONS = $derived([
    { button: 'a', label: t('Jugar o elegir'), detail: t('Abre la consola, el juego o la opción enfocada') },
    { button: 'lb', also: 'rb', label: t('Otra consola'), detail: t('La anterior o la siguiente') },
    { button: 'b', label: t('Volver'), detail: t('A la pantalla anterior') },
    { button: 'lt', also: 'rt', label: t('Saltar de letra'), detail: t('En listas largas') },
    { button: 'y', label: t('Menú del juego'), detail: t('Abrir con…, portada, filtrar, ocultar') },
    { button: 'view', label: t('Buscar'), detail: t('En todas las consolas a la vez') },
    { button: 'x', label: t('Favorito'), detail: t('Lo guarda en Favoritos') },
    { button: 'start', label: t('Opciones'), detail: t('Escanear, emuladores, revisión') },
  ])
</script>

<TopBar back={false}>
  {#key stepId}<h2 class="title">{titles.right}</h2>{/key}
</TopBar>

<WallColumn
  color={RELIX.color}
  ink={RELIX.ink}
  title={titles.left}
  label={step === 0 ? t('Primeros pasos') : t('Paso {n} de {total}', { n: step, total: STEPS.length - 1 })}
>
  {#snippet stand()}
    <ol class="pieces" aria-hidden="true">
      {#each STEPS as id, i (id)}
        <li class:gem={id === 'hello'} class:current={i === step} class:done={i < step}>
          {#if id === 'hello'}<Logo size={i === step ? 210 : 50} wordmark={false} />{:else}<ChannelIcon id={PIECES[id]} color="currentColor" size={i === step ? 112 : 32} />{/if}
        </li>
      {/each}
    </ol>
  {/snippet}

  {#if stepId === 'hello'}
    <p>
      {t(
        'Relix es la repisa de tus juegos en la Xbox: lee tu USB, abre cada juego con su emulador y lleva la cuenta de cuánto juegas.',
      )}
    </p>
    <p class="small">
      {t('Puedes saltar los pasos con')} <PadButton name="start" size={26} />
      {t('y verlos de nuevo en')} <strong>{t('Opciones › Revisión')}</strong>.
    </p>
  {:else if stepId === 'apptype'}
    <p>
      {t(
        'En la Xbox cada programa es App o Game, y Relix tiene que ser App: mientras juegas, la consola solo lo pausa, y al salir del emulador vuelves al instante, donde estabas.',
      )}
    </p>
    <p class="small">
      {t('Dev Home lo instala como Game y Relix no puede cambiarse solo: se hace en Dev Home, en un minuto.')}
    </p>
  {:else if stepId === 'usb'}
    <p>
      {t('Relix lee tus juegos de la carpeta')} <strong>roms</strong>
      {t('del USB, una carpeta por consola, igual que ES-DE.')}
    </p>
    <pre class="tree"><strong>{library.romRoot}</strong>
{#each exampleFolders as id (id)}├ <b>{library.folderOf(id)}</b>   {getPlatform(id)?.shortName}
{/each}└ …</pre>
  {:else if stepId === 'emulators'}
    <p>
      {t('Cada consola se abre con su emulador. Si algo falta, elige la consola y abre su guía con')}
      <PadButton name="a" size={26} />{t(': explica qué instalar y dónde va cada archivo.')}
    </p>
    <p class="ask">
      {t('Los emuladores se bajan en el PC desde')} <strong class="own-line">{t(DEVSTORE_LABEL)}</strong>
    </p>
  {:else if stepId === 'covers'}
    <p>
      {t(
        'Relix baja las portadas de libretro, las mismas de RetroArch, y una captura de cada juego para su ficha. Todo queda en tu USB junto a lo de ES-DE.',
      )}
    </p>
    <p class="small">
      {t('Si duda de cuál es la de un juego, te deja elegirla en')} <strong>{t('Opciones › Portadas')}</strong>.
    </p>
  {:else}
    <p>{t('Lo justo para moverte. La barra de abajo siempre dice qué hace cada botón en esa pantalla.')}</p>
    <p class="small">{t('¿Usas teclado? Flechas, Enter, Esc, X, Y, Q/E, V y M.')}</p>
  {/if}
</WallColumn>

{#key stepId}
  <section class="content">
    {#if stepId === 'hello'}
      <ol class="cards">
        {#each [
          { icon: 'swap', title: t('Relix como App'), text: t('Un ajuste en Dev Home para volver al instante') },
          { icon: 'usb', title: t('Tu USB'), text: t('Dónde van los juegos y si Relix puede guardar en él') },
          { icon: 'play', title: t('Emuladores'), text: t('Qué necesita cada consola, con su guía paso a paso') },
          { icon: 'cover', title: t('Portadas'), text: t('Bajarlas todas de una vez') },
          { icon: 'gamepad', title: t('Botones'), text: t('Lo justo para moverte por Relix') },
        ] as card (card.icon)}
          <li class="card line">
            <span class="badge"><ChannelIcon id={card.icon} color="currentColor" size={38} /></span>
            <span class="text">
              <strong>{card.title}</strong>
              <span>{card.text}</span>
            </span>
          </li>
        {/each}
      </ol>
    {:else if stepId === 'apptype'}
      <div class="line now">
        {#if appChecking}
          <span class="mark info"><span class="spinner" aria-hidden="true"></span></span>
          <span class="text"><strong>{t('Revisando cómo está Relix…')}</strong></span>
        {:else if appCheck?.state === 'ok'}
          <span class="mark ok" aria-hidden="true">{MARKS.ok}</span>
          <span class="text">
            <strong>{appCheck.title}</strong>
            <span>{t('Listo: no hay nada que cambiar.')}</span>
          </span>
        {:else if appCheck}
          <span class="mark error" aria-hidden="true">{MARKS.error}</span>
          <span class="text">
            <strong>{appCheck.title}</strong>
            <span>{t('La Xbox lo cierra cada vez que abres un juego. Cámbialo así:')}</span>
          </span>
        {:else}
          <span class="mark info" aria-hidden="true">{MARKS.info}</span>
          <span class="text">
            <strong>{t('Revisa que Relix esté como App')}</strong>
            <span>{t('Esta versión del shell no dice de qué tipo es. Así se ve y se cambia:')}</span>
          </span>
        {/if}
      </div>
      {#if !appChecking && appCheck?.state !== 'ok'}
        <ol class="steps">
          <li><span class="num">1</span><span>{t('Presiona el botón Xbox y vuelve a Dev Home.')}</span></li>
          <li><span class="num">2</span><span>{t('En la lista de juegos y apps, ponte sobre Relix, sin abrirlo.')}</span></li>
          <li>
            <span class="num">3</span>
            <span>{t('Presiona')} <PadButton name="view" size={30} /> {t('y elige View details.')}</span>
          </li>
          <li><span class="num">4</span><span>{t('En App type, elige App.')}</span></li>
          <li><span class="num">5</span><span>{t('Abre Relix otra vez: este paso quedará con ✓.')}</span></li>
        </ol>
      {/if}
    {:else if stepId === 'usb'}
      <ul class="list">
        {#if usbChecks.length <= 1 && systemStatus.running}
          <li class="line">
            <span class="mark info"><span class="spinner" aria-hidden="true"></span></span>
            <span class="text"><strong>{t('Revisando el USB…')}</strong></span>
          </li>
        {/if}
        {#each usbChecks as check (check.id)}
          <li class="line">
            <span class="mark {check.state}" aria-hidden="true">{MARKS[check.state]}</span>
            <span class="text">
              <strong>{check.title}</strong>
              <span>{check.detail}</span>
            </span>
          </li>
        {/each}
      </ul>
      {#if withGames.length > 0}
        {@const size = Math.min(92, Math.floor((1056 - (withGames.length - 1) * 14) / withGames.length))}
        <h3>{t('Consolas con juegos')}</h3>
        <ul class="consoles low-shelf" style:--size="{size}px">
          {#each withGames as p (p.id)}
            <li>
              <span class="console" style:background={p.color} title={p.name}>
                <ChannelIcon id={p.id} color={p.ink} size={Math.round(size * 0.5)} />
              </span>
              <small>{library.gamesFor(p.id).length}</small>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="empty">
          {t('Copia tus juegos en el PC, por ejemplo en')} <code>{library.romFolderPath('ps2')}</code>{t(', y escanéalos en')}
          <strong>{t('Opciones › Biblioteca')}</strong>.
        </p>
      {/if}
    {:else if stepId === 'emulators'}
      {#if shownConsoles.length === 0}
        <p class="empty">
          {t('Cuando copies juegos, aquí verás qué necesita cada consola. Mientras, todas las guías están en')}
          <strong>{t('Opciones › Consolas')}</strong>
          {t('con')} <PadButton name="y" size={26} />.
        </p>
      {:else}
        <div class="list">
          {#each shownConsoles as row, i (row.platform.id)}
            {@const focused = i === index}
            {@const p = row.platform}
            <button
              class="line row focus-ring"
              class:focused
              onmouseenter={() => move(i)}
              onclick={() => (i === index ? activate() : move(i))}
            >
              <span class="badge" style:background={p.color}>
                <ChannelIcon id={p.id} color={p.ink} size={38} />
              </span>
              <span class="text">
                <strong>{p.name}</strong>
                <span>{plural(row.games, 'juego', 'juegos')} · {row.emulator?.name ?? t('Cemu, desde Dev Home')}</span>
              </span>
              <span class="chips">
                {#if row.emu}
                  <span class="chip {row.emu.state}">
                    {row.emu.state === 'ok'
                      ? t('Instalado')
                      : row.emu.state === 'error'
                        ? t('Sin instalar')
                        : p.emulators.length
                          ? t('Se revisa en la Xbox')
                          : 'Dev Home'}
                  </span>
                {/if}
                {#if row.bios}
                  <span class="chip {row.bios.state}">
                    {row.bios.state === 'ok' ? t('BIOS lista') : row.bios.state === 'warn' ? t('Falta BIOS') : t('BIOS: no la veo')}
                  </span>
                {/if}
                {#if focused}<span class="go"><PadButton name="a" size={28} /> {t('Guía')}</span>{/if}
              </span>
            </button>
          {/each}
        </div>
        {#if consoleRows.length > MAX_CONSOLES}
          <p class="more">
            {t('Y {consoles}: las ves todas en', { consoles: plural(consoleRows.length - MAX_CONSOLES, 'consola más', 'consolas más') })}
            <strong>{t('Opciones › Revisión')}</strong>.
          </p>
        {/if}
      {/if}
    {:else if stepId === 'covers'}
      {@const ratio = coverTotals.total > 0 ? coverTotals.withCover / coverTotals.total : 0}
      {#if coverShelf.length > 0}
        <ul class="boxes low-shelf">
          {#each coverShelf as box (box.game.id)}
            <li><CoverArt game={box.game} platform={gamePlatform(box.game)} width={box.w} height={box.h} thumb /></li>
          {/each}
        </ul>
      {/if}
      <p class="figure">
        <strong>{t('{n} de {total}', { n: coverTotals.withCover, total: coverTotals.total })}</strong>
        {t('juegos con portada')}
      </p>
      <i class="meter" aria-hidden="true"><i style:width="{ratio * 100}%"></i></i>
      <p class="status">
        {#if searching}
          <span class="spinner" aria-hidden="true"></span>
          {#if covers.progress}
            {getPlatform(covers.progress.system)?.shortName}:
            {covers.progress.phase === 'download'
              ? t('bajando {n} de {total}', { n: covers.progress.done, total: covers.progress.total })
              : covers.progress.phase === 'shots'
                ? t('capturas {n} de {total}', { n: covers.progress.done, total: covers.progress.total })
                : t('buscando…')}
          {:else}
            {t('Buscando…')}
          {/if}
          <small>{t('Puedes seguir: la búsqueda continúa.')}</small>
        {:else if coverDone}
          {coverDone}
        {:else if coverTotals.total === 0}
          {t('Cuando tengas juegos, las portadas se buscan en')} <strong>{t('Opciones › Portadas')}</strong>.
        {:else if missingCovers === 0 && !needsSearch}
          {t('¡Ya están todas!')}
        {:else if missingCovers === 0}
          {t('Tienes todas las portadas. A algunos juegos les falta la captura del fondo.')}
        {:else}
          {t('Faltan {n}. Bajarlas toma unos minutos.', { n: missingCovers })}
        {/if}
      </p>
      {#if checkById.get('internet')?.state === 'warn'}
        <p class="warn-note">{t('Relix no llega al servidor de portadas: revisa la red de la Xbox.')}</p>
      {/if}
      {#if items.includes('search')}
        <button
          class="secondary focus-ring"
          class:focused={focusedItem === 'search'}
          onmouseenter={() => move(0)}
          onclick={() => (index === 0 ? activate() : move(0))}
        >
          <ChannelIcon id="download" color="currentColor" size={40} />
          {t('Buscar ahora')}
        </button>
      {/if}
    {:else}
      <ul class="buttons">
        {#each BUTTONS as b (b.button)}
          <li>
            <span class="pads">
              <PadButton name={b.button} size={46} />
              {#if b.also}<PadButton name={b.also} size={46} />{/if}
            </span>
            <span class="text">
              <strong>{b.label}</strong>
              <span>{b.detail}</span>
            </span>
          </li>
        {/each}
      </ul>
    {/if}

    <button
      class="primary focus-ring"
      class:focused={focusedItem === 'next'}
      onmouseenter={() => move(items.length - 1)}
      onclick={() => (focusedItem === 'next' ? activate() : move(items.length - 1))}
    >
      <PadButton name="a" size={34} />
      {primaryLabel}
    </button>
  </section>
{/key}

<HintBar
  hints={[
    { button: 'a', label: hintA },
    ...(step > 0 ? [{ button: /** @type {const} */ ('b'), label: t('Atrás') }] : []),
    ...(stepId === 'hello' ? [{ button: /** @type {const} */ ('y'), label: otherLanguage }] : []),
    ...(step < STEPS.length - 1 ? [{ button: /** @type {const} */ ('start'), label: t('Saltar') }] : []),
  ]}
/>

<style>
  .title {
    margin: 0;
    padding-top: 4px;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 40px;
    line-height: 1.1;
    white-space: nowrap;
    animation: slide 300ms var(--spring) both;
  }

  /* ── The shelf: one piece per step; the ones to come leave their place marked ── */
  .pieces {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    width: 100%;
  }
  .pieces li {
    display: grid;
    place-items: center;
    flex: none;
    width: 58px;
    height: 58px;
    border: 3px dashed rgb(255 255 255 / 0.4);
    border-bottom: 0;
    border-radius: 16px 16px 0 0;
    color: rgb(255 255 255 / 0.6);
    transition:
      width 340ms var(--spring),
      height 340ms var(--spring);
  }
  .pieces li.done {
    border: 0;
    border-radius: 16px;
    background: rgb(255 255 255 / 0.24);
    color: #ffffff;
  }
  .pieces li.current {
    width: 206px;
    height: 206px;
    border: 0;
    border-radius: 52px;
    background: #ffffff; /* in both themes: on the dark wall the panels' slate wouldn't stand out */
    color: #23304a;
    box-shadow: 12px 0 22px -12px rgb(0 0 0 / 0.45);
  }
  /* the gem stands on its point, without a tile */
  .pieces li.gem {
    background: none;
    box-shadow: none;
    place-items: end center;
  }
  .pieces li.gem > :global(.logo) {
    margin-bottom: -7%;
  }

  .tree {
    margin: 20px 0 0;
    padding: 16px 22px 18px;
    border-radius: 18px;
    background: rgb(255 255 255 / 0.12);
    font-family: var(--font-body);
    font-size: 24px;
    line-height: 1.5;
    white-space: pre;
  }
  .own-line {
    display: block;
  }

  /* ── The right side ───────────────────── */
  .content {
    position: absolute;
    left: 752px;
    right: 112px;
    top: 158px;
    bottom: 122px;
    display: flex;
    flex-direction: column;
    animation: slide 320ms 40ms var(--spring) both;
  }
  @keyframes slide {
    from {
      opacity: 0;
      transform: translateX(28px);
    }
  }
  .text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }
  .text strong {
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 30px;
    line-height: 1.12;
  }
  .text span {
    font-size: 24px;
    line-height: 1.32;
    color: var(--ink-soft);
  }

  /* flat lines set apart by a hairline, like Options' rows */
  .cards,
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .line {
    position: relative;
    display: flex;
    align-items: center;
    gap: 22px;
    width: 100%;
    min-height: 88px;
    padding: 8px 0;
    text-align: left;
  }
  .line + .line::before {
    content: '';
    position: absolute;
    left: 84px;
    right: 0;
    top: -8px;
    height: 2px;
    background: var(--sky-deep);
  }
  .cards {
    gap: 20px;
  }
  .cards .line {
    min-height: 96px;
  }
  .cards .line + .line::before {
    top: -11px;
  }
  /* the consoles in Emulators, which open their guide: the focused one is a card */
  .line.row {
    margin: 0 -14px;
    padding: 8px 20px 8px 14px;
    width: auto;
    border-radius: 20px;
  }
  .line.row + .row::before {
    left: 98px;
    right: 14px;
  }
  .line.row.focus-ring.focused {
    background: var(--cloud);
    transform: none;
    box-shadow:
      0 0 0 5px var(--ring-gap),
      0 0 0 11px var(--pop);
    z-index: 1;
  }
  .line.row.focused::before,
  .line.row.focused + .row::before {
    opacity: 0;
  }

  /* how Relix is now, on a card: it's what this step is about */
  .line.now {
    padding: 16px 28px 16px 18px;
    border-radius: 24px;
    background: var(--cloud);
  }
  .steps {
    list-style: none;
    margin: 22px 0 0;
    padding: 0;
    display: grid;
  }
  .steps li {
    display: flex;
    align-items: center;
    gap: 22px;
    min-height: 86px;
    padding: 8px 0 8px 18px;
    font-size: 27px;
    line-height: 1.35;
  }
  .steps li + li {
    border-top: 2px solid var(--sky-deep);
  }
  .num {
    display: grid;
    place-items: center;
    flex: none;
    width: 54px;
    height: 54px;
    border-radius: 17px;
    background: var(--cloud);
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 28px;
    line-height: 1;
    padding-top: 4px;
  }
  .steps :global(.pad) {
    vertical-align: -6px;
  }

  .badge,
  .mark {
    display: grid;
    place-items: center;
    flex: none;
    width: 62px;
    height: 62px;
    border-radius: 19px;
  }
  .badge {
    background: var(--cloud);
  }
  .mark {
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 36px;
    line-height: 1;
    padding-top: 4px;
  }
  .mark.ok {
    background: var(--ok-bg);
    color: var(--ok-ink);
  }
  .mark.warn {
    background: var(--sun);
  }
  .mark.error {
    background: var(--bad);
    color: #ffffff;
  }
  .mark.info {
    background: var(--cloud);
    color: var(--ink-soft);
  }
  .now .mark.info {
    background: var(--sky);
  }
  .chips {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: none;
  }
  .chip {
    padding: 5px 16px 7px;
    border-radius: 999px;
    font-weight: 700;
    font-size: 23px;
    background: var(--cloud);
    color: var(--ink-soft);
  }
  .focused .chip {
    background: var(--sky);
  }
  .line .chip.ok {
    background: var(--ok-bg);
    color: var(--ok-ink);
  }
  .line .chip.warn {
    background: var(--sun);
    color: var(--ink);
  }
  .line .chip.error {
    background: var(--pop-soft);
    color: var(--ink);
  }
  .go {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-left: 10px;
    font-weight: 700;
    font-size: 24px;
  }

  /* ── A board of their own, up to the edge of the screen ── */
  h3 {
    margin: 34px 0 20px;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 30px;
    line-height: 1.1;
  }
  .low-shelf {
    list-style: none;
    margin: 0 -112px 0 -64px;
    padding: 0 112px 0 64px;
    display: flex;
    align-items: flex-end;
    border-bottom: 42px solid var(--sky-deep);
    box-shadow: inset 0 -4px 0 var(--cloud);
  }
  .low-shelf li {
    position: relative;
    flex: none;
    margin-bottom: 4px;
  }
  .consoles {
    gap: 14px;
  }
  .console {
    display: grid;
    place-items: center;
    width: var(--size);
    height: var(--size);
    border-radius: 30%;
    box-shadow: inset 0 -6px 0 rgb(0 0 0 / 0.1);
  }
  /* how many games, on the board's edge */
  .consoles small {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(100% + 11px);
    text-align: center;
    font-weight: 700;
    font-size: 24px;
    line-height: 1.1;
  }
  .empty,
  .more {
    margin: 22px 0 0;
    font-size: 26px;
    line-height: 1.45;
    color: var(--ink-soft);
  }
  .empty code {
    font-family: var(--font-body);
    font-weight: 700;
    color: var(--ink);
    background: var(--cloud);
    padding: 2px 12px;
    border-radius: 10px;
  }
  .empty strong,
  .more strong {
    color: var(--ink);
  }

  /* ── Covers ──────────────────────────── */
  .boxes {
    justify-content: space-between;
    border-bottom-width: 14px;
  }
  .figure {
    margin: 34px 0 0;
    font-weight: 700;
    font-size: 28px;
    line-height: 1.1;
    color: var(--ink-soft);
  }
  .figure strong {
    margin-right: 10px;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 62px;
    letter-spacing: -0.02em;
    color: var(--ink);
  }
  .meter {
    display: block;
    flex: none;
    height: 14px;
    margin: 12px 0 0;
    border-radius: 999px;
    background: var(--sky-deep);
    overflow: hidden;
  }
  .meter i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--ink);
    transition: width 400ms ease;
  }
  .status {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 12px;
    margin: 18px 0 0;
    font-size: 26px;
    line-height: 1.4;
  }
  .status small {
    font-size: 24px;
    color: var(--ink-soft);
  }
  .warn-note {
    align-self: flex-start;
    margin: 14px 0 0;
    padding: 10px 20px 12px;
    border-radius: 16px;
    background: var(--sun);
    font-size: 24px;
    line-height: 1.35;
  }
  .secondary {
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 28px;
    padding: 14px 32px 14px 22px;
    border-radius: 22px;
    background: var(--cloud);
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 30px;
    line-height: 1.1;
  }

  /* ── Buttons ─────────────────────────── */
  .buttons {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: 1fr 1.1fr;
    gap: 0 48px;
  }
  .buttons li {
    display: flex;
    align-items: center;
    gap: 20px;
    height: 138px;
    border-top: 2px solid var(--sky-deep);
  }
  .buttons li:nth-child(-n + 2) {
    border-top: 0;
  }
  .pads {
    display: flex;
    justify-content: flex-end;
    gap: 6px;
    flex: none;
  }
  .buttons li:nth-child(even) .pads {
    width: 148px;
  }

  .primary {
    align-self: flex-end;
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 14px 36px 14px 20px;
    border-radius: 999px;
    background: var(--pop);
    color: var(--on-color);
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 34px;
    line-height: 1.2;
    box-shadow: inset 0 -6px 0 rgb(0 0 0 / 0.12);
  }
  .primary.focus-ring.focused {
    transform: none;
    box-shadow:
      inset 0 -6px 0 rgb(0 0 0 / 0.12),
      0 0 0 6px var(--ring-gap),
      0 0 0 13px var(--pop);
  }
  .primary :global(.pad) {
    background: var(--on-color);
    color: var(--btn-a);
  }
  .spinner {
    display: inline-block;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: 5px solid var(--pop-soft);
    border-top-color: var(--pop);
    animation: spin 700ms linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
