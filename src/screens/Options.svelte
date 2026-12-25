<script>
  // Options: the sections in a list on the left (LB/RB, or ← and then ↑ ↓), each one in
  // src/screens/options/. This screen holds that list, which row has the focus and the
  // rows that slide; the section on screen draws its rows and says what they do.
  import { untrack } from 'svelte'
  import { t } from '../lib/i18n/i18n.svelte.js'
  import ChannelIcon from '../lib/ui/ChannelIcon.svelte'
  import { RELIX } from '../lib/ui/channels.js'
  import { plural } from '../lib/ui/format.js'
  import HintBar from '../lib/ui/HintBar.svelte'
  import { pushHandler } from '../lib/ui/input.js'
  import Logo from '../lib/ui/Logo.svelte'
  import { sound } from '../lib/ui/sound.js'
  import { systemStatus } from '../lib/ui/systemStatus.svelte.js'
  import TopBar from '../lib/ui/TopBar.svelte'
  import LogViewer from './LogViewer.svelte'
  import About from './options/About.svelte'
  import CheckSection from './options/CheckSection.svelte'
  import ConsolesSection from './options/ConsolesSection.svelte'
  import CoversSection from './options/CoversSection.svelte'
  import Facts from './options/Facts.svelte'
  import Intro from './options/Intro.svelte'
  import LibrarySection from './options/LibrarySection.svelte'
  import PreferencesSection from './options/PreferencesSection.svelte'
  import YourTime from './options/YourTime.svelte'
  import './options/rows.css'

  /** @typedef {import('./options/section.js').Section} Section @typedef {import('./options/section.js').Hint} Hint */

  /**
   * @type {{
   *   onBack: () => void,
   *   onToast: (message: string) => void,
   *   onPickCovers: () => void,
   *   onRenameFiles: () => void,
   *   onGameInfo: () => void,
   *   onGuide: (systemId: string, from: { section: string, row: string }) => void,
   *   onWelcome: () => void,
   *   initialSection?: string,
   *   initialRow?: string,
   * }}
   *   initialRow: the row with the focus on opening (e.g. the console of the guide you're coming back from).
   *   In Checkup the console is enough: "psx" focuses its first check ("emu:psx").
   */
  let {
    onBack,
    onToast,
    onPickCovers,
    onRenameFiles,
    onGameInfo,
    onGuide,
    onWelcome,
    initialSection = 'library',
    initialRow,
  } = $props()

  // Sections: they change with LB/RB, just like the consoles in the library
  const SECTIONS = $derived([
    { id: 'library', icon: 'usb', name: t('Biblioteca') },
    { id: 'consoles', icon: 'gamepad', name: t('Consolas') },
    { id: 'check', icon: 'check', name: t('Revisión') },
    { id: 'covers', icon: 'cover', name: t('Portadas') },
    { id: 'preferences', icon: 'options', name: t('Preferencias') },
    { id: 'time', icon: 'time', name: t('Tu tiempo') },
    { id: 'about', icon: '', name: t('Acerca de') },
  ])
  /** Each list's name for screen readers */
  const LISTS = $derived(
    /** @type {Record<string, string>} */ ({
      library: t('Escanear consolas'),
      consoles: t('Emulador de cada consola'),
      check: t('Revisión del sistema'),
      covers: t('Portadas'),
      preferences: t('Preferencias'),
    }),
  )

  // It only matters on opening (e.g. back to Covers from "Pick by hand")
  // svelte-ignore state_referenced_locally
  let section = $state(initialSection)
  /** The ones to read: no rows and nothing to focus */
  const readOnly = $derived(section === 'time' || section === 'about')
  let index = $state(0)
  /** Whether the controller is on the list of sections (← from the rows, → or A to go back) */
  let onList = $state(false)
  /** In the ones to read there's nowhere else to be */
  const listFocused = $derived(onList || readOnly)
  /** The row the section shows with the focus: none while it's on the list */
  const shownIndex = $derived(listFocused ? -1 : index)
  /** The section on screen (none in the ones to read) */
  let current = $state(/** @type {Section | undefined} */ (undefined))
  /** A section moves its own focus (a console being ordered, a check that went away) @param {number} next */
  const setIndex = (next) => (index = next)
  const ROWS = $derived(readOnly ? [] : (current?.rows() ?? []))
  /** The diagnostic log viewer, on top of Checkup */
  let showLog = $state(false)

  // The row to focus on opening, once its section has its rows: exact or, in
  // Checkup, that console's first check
  let pendingRow = untrack(() => initialRow)
  $effect(() => {
    const rows = ROWS
    if (!pendingRow || rows.length === 0) return
    const row = pendingRow
    pendingRow = undefined
    const exact = rows.indexOf(row)
    untrack(() => (index = Math.max(0, exact >= 0 ? exact : rows.findIndex((id) => id.endsWith(`:${row}`)))))
  })

  // A list that slides: just enough scroll for the focused row to stay
  // fully in view, with a margin for its ring
  let rowsScroll = $state(0)
  /** @type {HTMLElement | undefined} */
  let rowsEl = $state()
  $effect(() => {
    const el = /** @type {HTMLElement | undefined} */ (rowsEl?.children[index])
    const view = rowsEl?.parentElement?.clientHeight ?? 0
    if (!rowsEl || !el || !view) return
    const MARGIN = 32
    const top = el.offsetTop
    const bottom = top + el.offsetHeight
    const max = Math.max(0, rowsEl.scrollHeight - view)
    untrack(() => {
      let next = rowsScroll
      if (top - next < MARGIN) next = top - MARGIN
      else if (bottom - next > view - MARGIN) next = bottom - view + MARGIN
      rowsScroll = Math.max(0, Math.min(next, max))
    })
  })

  /** @type {Hint[]} */
  const COMMON = $derived([
    { button: 'lb', also: 'rb', label: t('Secciones') },
    { button: 'b', label: t('Volver') },
  ])
  const hints = $derived(
    readOnly || !current
      ? COMMON
      : onList
        ? [{ button: /** @type {const} */ ('a'), label: t('Entrar') }, ...COMMON]
        : current.hints(COMMON),
  )

  /** @param {string} id */
  function openSection(id) {
    if (id === section) return
    section = id
    index = 0
    rowsScroll = 0
    sound.move()
  }

  /** @param {number} delta */
  function switchSection(delta) {
    const next = SECTIONS.findIndex((s) => s.id === section) + delta
    if (next >= 0 && next < SECTIONS.length) openSection(SECTIONS[next].id)
  }

  /** To a row, also from the list @param {number} next */
  function move(next) {
    if (next < 0 || next >= ROWS.length || (next === index && !onList)) return
    onList = false
    index = next
    sound.move()
  }

  $effect(() =>
    pushHandler((action) => {
      if (!listFocused && current?.handle?.(action)) return
      if (listFocused && (action === 'up' || action === 'down')) {
        // from one to read to one with rows, it's still on the list
        onList = true
        switchSection(action === 'up' ? -1 : 1)
      } else if (listFocused && (action === 'a' || action === 'right')) move(Math.min(index, ROWS.length - 1))
      else if (action === 'left') !listFocused && ((onList = true), sound.move())
      else if (action === 'up') move(index - 1)
      else if (action === 'down') move(index + 1)
      else if (action === 'lb') switchSection(-1)
      else if (action === 'rb') switchSection(1)
      else if (action === 'a') current?.activate()
      else if (action === 'b' || action === 'start') (sound.back(), onBack())
    }),
  )
</script>

<TopBar>
  <h2>{SECTIONS.find((s) => s.id === section)?.name}</h2>
  <Facts {section} />
</TopBar>

<nav class="wall side" style:--c={RELIX.color} style:--c-ink={RELIX.ink} aria-label={t('Secciones')}>
  <h1>{t('Opciones')}</h1>
  <ul>
    {#each SECTIONS as s (s.id)}
      <li>
        <button
          class="tab"
          class:active={s.id === section}
          class:focused={s.id === section && listFocused}
          onclick={() => ((onList = true), openSection(s.id))}
        >
          <span class="icon">
            {#if s.icon}<ChannelIcon id={s.icon} color="currentColor" size={36} />{:else}<Logo size={31} wordmark={false} />{/if}
          </span>
          {s.name}
          {#if s.id === 'check' && systemStatus.summary.errors > 0}
            <!-- the same count as the Options tile on the home screen: what's left to fix -->
            <span class="tab-alert" aria-label={plural(systemStatus.summary.errors, 'cosa por arreglar', 'cosas por arreglar')}>
              {systemStatus.summary.errors}
            </span>
          {/if}
        </button>
      </li>
    {/each}
  </ul>
  <Intro {section} />
</nav>

{#if section === 'time'}
  <YourTime />
{:else if section === 'about'}
  <About />
{:else}
  <!-- With twelve consoles the rows don't fit: the list slides to show the focused one -->
  <div class="rows-window">
    <section
      class="rows"
      class:review={section === 'check'}
      aria-label={LISTS[section]}
      bind:this={rowsEl}
      style:transform="translateY({-rowsScroll}px)"
    >
      {#if section === 'library'}
        <LibrarySection bind:this={current} index={shownIndex} onMove={move} {onToast} {onRenameFiles} {onGameInfo} />
      {:else if section === 'consoles'}
        <ConsolesSection bind:this={current} bind:index={() => shownIndex, setIndex} onMove={move} {onToast} {onGuide} />
      {:else if section === 'check'}
        <CheckSection
          bind:this={current}
          bind:index={() => shownIndex, setIndex}
          onMove={move}
          {onToast}
          {onGuide}
          {onWelcome}
          onLog={() => (showLog = true)}
        />
      {:else if section === 'covers'}
        <CoversSection bind:this={current} index={shownIndex} onMove={move} {onToast} {onPickCovers} />
      {:else}
        <PreferencesSection bind:this={current} index={shownIndex} onMove={move} />
      {/if}
    </section>
  </div>
{/if}

<HintBar {hints} />

{#if showLog}
  <LogViewer onClose={() => (showLog = false)} />
{/if}

<style>
  h2 {
    flex: none;
    margin: 0 34px 0 0;
    padding-top: 4px;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 44px;
    line-height: 1.1;
  }
  .side {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 688px;
    padding: 152px 48px 0 112px;
  }
  h1 {
    margin: 0 0 14px;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 64px;
    line-height: 1;
    letter-spacing: -0.02em;
  }
  ul {
    display: grid;
    gap: 4px;
    list-style: none;
    margin: 0 0 0 -14px;
    padding: 0;
  }
  .tab {
    display: flex;
    align-items: center;
    gap: 18px;
    width: 100%;
    height: 62px;
    padding: 0 20px 0 14px;
    border-radius: 18px;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 30px;
    line-height: 1;
    color: var(--wall-soft);
    text-align: left;
    transition:
      background-color 160ms ease,
      box-shadow 200ms ease,
      color 160ms ease;
  }
  .icon {
    display: grid;
    place-items: center;
    width: 40px;
    margin-top: -4px;
  }
  /* white in both themes: the panels' slate wouldn't stand out on the dark wall */
  .tab.active {
    background: #ffffff;
    color: #23304a;
  }
  .tab.focused {
    box-shadow:
      0 0 0 5px var(--ring-gap),
      0 0 0 11px var(--pop);
  }
  /* the gear's hole takes the color of what's behind it */
  .icon {
    --cloud: var(--wall);
  }
  .tab.active .icon {
    --cloud: #ffffff;
  }
  .tab-alert {
    display: grid;
    place-items: center;
    min-width: 38px;
    height: 38px;
    margin: -4px 0 0 auto;
    padding: 3px 10px 0;
    border-radius: 999px;
    background: var(--bad);
    color: #ffffff;
    font-weight: 800;
    font-size: 23px;
  }
</style>
