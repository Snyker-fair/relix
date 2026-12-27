<script>
  /**
   * Options › About: Relix's version and license, which emulators the console has and
   * where Relix keeps things on the USB drive. It's read-only: there's nothing to focus.
   */
  import { mode } from '../../lib/core/bridge.js'
  import { PLATFORMS } from '../../lib/core/platforms.js'
  import { BUILD_DATE } from '../../lib/core/version.js'
  import { listJoin, t } from '../../lib/i18n/i18n.svelte.js'
  import { collections } from '../../lib/ui/collections.svelte.js'
  import { emulators } from '../../lib/ui/emulators.svelte.js'
  import { formatDate, plural, timeAgo } from '../../lib/ui/format.js'
  import { library } from '../../lib/ui/library.svelte.js'
  import { userData } from '../../lib/ui/userData.svelte.js'

  /** "E:\roms" -> "E:" */
  const drive = $derived(library.romRoot.replace(/[\\/]+roms[\\/]*$/i, '') || 'E:')

  // The names of files and folders on the USB drive are the same in any language
  const paths = $derived([
    { label: t('Juegos'), path: `${library.romRoot}\\${t('<consola>')}` },
    { label: t('Portadas'), path: `${drive}\\ES-DE\\downloaded_media` },
    { label: t('Colecciones'), path: `${drive}\\ES-DE\\collections` },
    { label: t('Tus datos'), path: `${drive}\\relix\\data.json` },
    { label: t('Respaldos'), path: `${drive}\\relix\\backups ${t('(7 días)')}` },
    { label: t('Registro'), path: `${drive}\\relix\\log.txt` },
    { label: t('Caché'), path: `${drive}\\relix\\cache ${t('(se puede borrar)')}` },
  ])

  /** "2026-10-16" -> "16 oct 2026" in Spanish ("Oct 16, 2026" in English) */
  const buildDate = $derived(
    BUILD_DATE ? formatDate(new Date(`${BUILD_DATE}T12:00:00`), { day: 'numeric', month: 'short', year: 'numeric' }) : '',
  )

  /** Your library in a sentence: what there's none of doesn't show */
  const numbers = $derived.by(() => {
    const consoles = PLATFORMS.filter((p) => library.gamesFor(p.id).length > 0).length
    const covers = PLATFORMS.reduce((n, p) => n + library.coverCount(p.id).withCover, 0)
    const hidden = library.hiddenCount()
    return listJoin(
      [
        plural(library.all.length, 'juego', 'juegos'),
        consoles > 0 && plural(consoles, 'consola', 'consolas'),
        covers > 0 && t('{n} con portada', { n: covers }),
        library.favorites.length > 0 && plural(library.favorites.length, 'favorito', 'favoritos'),
        collections.visible.length > 0 && plural(collections.visible.length, 'colección', 'colecciones'),
        hidden > 0 && plural(hidden, 'oculto', 'ocultos'),
      ].filter((text) => text !== false),
    )
  })

  /** How the backup on the USB drive is doing */
  const saveState = $derived.by(() => {
    if (userData.status === 'error') return { tone: 'bad', text: t('No se pudo guardar') }
    if (userData.status === 'off') return { tone: 'muted', text: t('Solo en la app') }
    if (userData.status === 'pending') return { tone: 'muted', text: t('Guardando…') }
    return {
      tone: 'ok',
      text: userData.savedAt ? t('Guardado {when}', { when: timeAgo(userData.savedAt) }) : t('Al día'),
    }
  })

  /**
   * Each emulator app once (RetroArch covers many consoles), with what
   * the Xbox says it has installed.
   */
  const apps = $derived.by(() => {
    /** @type {Map<string, { protocol: string, name: string, installed: boolean | null }>} */
    const byProtocol = new Map()
    for (const p of PLATFORMS) {
      for (const e of p.emulators) {
        const { protocol } = e.launcher
        if (byProtocol.has(protocol)) continue
        const name = protocol === 'retroarch' ? 'RetroArch' : e.name
        byProtocol.set(protocol, { protocol, name, installed: emulators.isInstalled(e) })
      }
    }
    return [...byProtocol.values()]
  })
</script>

<section class="about" aria-label={t('Acerca de Relix')}>
  <article>
    <h3>
      {t('Emuladores en la consola')}
      <small>
        {emulators.installed
          ? t('{installed} de {total}', {
              installed: plural(apps.filter((a) => a.installed).length, 'instalado', 'instalados'),
              total: apps.length,
            })
          : t('Relix lo revisa al abrir en la Xbox.')}
      </small>
    </h3>
    <ul class="apps">
      {#each apps as app (app.protocol)}
        <li class:on={app.installed === true} class:off={app.installed === false}>
          <span class="mark" aria-hidden="true">{app.installed === true ? '✓' : app.installed === false ? '' : '?'}</span>
          {app.name}
        </li>
      {/each}
    </ul>
  </article>

  <article>
    <h3>{t('En tu USB')} <small class={saveState.tone}>{saveState.text}</small></h3>
    <dl>
      {#each paths as item (item.label)}
        <div>
          <dt>{item.label}</dt>
          <dd>{item.path}</dd>
        </div>
      {/each}
    </dl>
  </article>

  <article>
    <h3>{t('Tu biblioteca')}</h3>
    <p class="numbers">{numbers}</p>
  </article>

  <!-- The notice the GPL asks for in an interactive program: author, license, no warranty and where to read it -->
  <footer>
    <p>
      <strong>© 2026 snyker-fair</strong>
      {t('Licencia GPL-3.0 o posterior, sin garantía: compártelo y modifícalo bajo sus términos (ver LICENSE).')}
    </p>
    <p>
      {t('Portadas de libretro, formato de ES-DE, letras SIL OFL.')}
      {#if buildDate}{t('Compilada el {date}', { date: buildDate })},{/if}
      {mode === 'xbox' ? t('Xbox en Modo Desarrollador') : t('demo en el navegador')}.
    </p>
  </footer>
</section>

<style>
  .about {
    position: absolute;
    left: 752px;
    right: 112px;
    top: 166px;
    bottom: 116px;
    display: flex;
    flex-direction: column;
  }
  article + article {
    margin-top: 26px;
  }
  h3 {
    display: flex;
    align-items: baseline;
    gap: 18px;
    margin: 0 0 14px;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 31px;
    line-height: 1.1;
  }
  h3 small {
    font-family: var(--font-body);
    font-weight: 700;
    font-size: 23px;
    color: var(--ink-soft);
  }
  h3 small.ok {
    color: var(--ok-ink);
  }
  h3 small.bad {
    color: var(--bad);
  }
  .apps {
    display: grid;
    grid-template-columns: repeat(4, auto);
    justify-content: space-between;
    gap: 10px 24px;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .apps li {
    display: flex;
    align-items: center;
    gap: 12px;
    font-weight: 700;
    font-size: 25px;
    white-space: nowrap;
  }
  .apps .off {
    font-weight: 400;
    color: var(--ink-soft);
  }
  .mark {
    display: grid;
    place-items: center;
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 3px solid var(--sky-deep);
    font-size: 21px;
    line-height: 1;
  }
  .apps .on .mark {
    border-color: var(--ok-bg);
    background: var(--ok-bg);
    color: var(--ok-ink);
  }
  dl {
    margin: 0;
  }
  dl div {
    display: flex;
    align-items: baseline;
    gap: 24px;
    padding: 5px 0 6px;
    border-top: 2px solid var(--sky-deep);
    font-size: 24px;
    line-height: 1.3;
  }
  dt {
    flex: none;
    width: 200px;
    color: var(--ink-soft);
  }
  dd {
    margin: 0;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .numbers {
    margin: -6px 0 0;
    font-weight: 700;
    font-size: 25px;
    line-height: 1.35;
  }
  footer {
    margin-top: auto;
    font-size: 22px;
    line-height: 1.4;
    color: var(--ink-soft);
  }
  footer p {
    margin: 0 0 4px;
  }
  footer strong {
    color: var(--ink);
  }
</style>
