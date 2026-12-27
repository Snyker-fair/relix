<script>
  // Options: the section's numbers, next to its name
  import { REGION_NAMES } from '../../lib/core/coverMatch.js'
  import { PLATFORMS } from '../../lib/core/platforms.js'
  import { totalSeconds } from '../../lib/core/userData.js'
  import { VERSION } from '../../lib/core/version.js'
  import { t } from '../../lib/i18n/i18n.svelte.js'
  import { emulators } from '../../lib/ui/emulators.svelte.js'
  import { plural } from '../../lib/ui/format.js'
  import { library } from '../../lib/ui/library.svelte.js'
  import { settings } from '../../lib/ui/settings.svelte.js'
  import { systemStatus } from '../../lib/ui/systemStatus.svelte.js'
  import { updates } from '../../lib/ui/updates.svelte.js'

  /** @type {{ section: string }} */
  let { section } = $props()

  /** How many different emulator apps the Xbox has (RetroArch counts once) */
  const installedApps = $derived(
    new Set(
      PLATFORMS.flatMap((p) => p.emulators)
        .filter((e) => emulators.isInstalled(e) === true)
        .map((e) => e.launcher.protocol),
    ).size,
  )
  const covers = $derived(
    PLATFORMS.reduce(
      (sum, p) => {
        const count = library.coverCount(p.id)
        return { withCover: sum.withCover + count.withCover, total: sum.total + count.total }
      },
      { withCover: 0, total: 0 },
    ),
  )
  const plays = $derived(
    Object.entries(library.playtime).reduce((n, [id, s]) => n + (library.byId.has(id) ? s.plays : 0), 0),
  )

  /** @type {Array<{ text: string, tone?: string }>} */
  const facts = $derived.by(() => {
    if (section === 'library') return [{ text: plural(library.all.length, 'juego', 'juegos') }, { text: library.romRoot }]
    if (section === 'consoles') {
      return [
        { text: plural(PLATFORMS.length, 'consola', 'consolas') },
        ...(emulators.installed ? [{ text: plural(installedApps, 'emulador instalado', 'emuladores instalados') }] : []),
      ]
    }
    if (section === 'check') {
      const { errors, warnings } = systemStatus.summary
      if (systemStatus.running && !systemStatus.checkedAt) return [{ text: t('Revisando…') }]
      if (errors + warnings === 0) return [{ text: t('Todo en orden'), tone: 'ok' }]
      return [
        ...(errors > 0 ? [{ text: plural(errors, 'cosa por arreglar', 'cosas por arreglar'), tone: 'error' }] : []),
        ...(warnings > 0 ? [{ text: plural(warnings, 'aviso', 'avisos'), tone: 'warn' }] : []),
      ]
    }
    if (section === 'covers') {
      return [
        { text: t('{n} de {total} con portada', { n: covers.withCover, total: covers.total }) },
        { text: t('Región: {region}', { region: t(REGION_NAMES[settings.coverRegion]) }) },
      ]
    }
    if (section === 'time') {
      return totalSeconds(library.playtime, (id) => library.byId.has(id)) > 0 ? [{ text: plural(plays, 'partida', 'partidas') }] : []
    }
    if (section === 'about') {
      return updates.available && updates.latest
        ? [{ text: t('Hay una versión nueva: {version}', { version: updates.latest.version }), tone: 'new' }]
        : [{ text: t('Versión {version}', { version: VERSION }) }]
    }
    return []
  })
</script>

<ul>
  {#each facts as fact (fact.text)}
    <li class={fact.tone}>{fact.text}</li>
  {/each}
</ul>

<style>
  ul {
    display: flex;
    align-items: center;
    gap: 28px;
    list-style: none;
    margin: 6px 0 0;
    padding: 0;
  }
  li {
    font-weight: 700;
    font-size: 25px;
    white-space: nowrap;
    color: var(--ink-soft);
  }
  .ok,
  .warn,
  .error,
  .new {
    margin-right: -12px;
    padding: 5px 20px 7px;
    border-radius: 999px;
    color: var(--ink);
  }
  .ok {
    background: var(--ok-bg);
    color: var(--ok-ink);
  }
  .warn {
    background: var(--sun);
  }
  .error {
    background: var(--bad);
    color: #ffffff;
  }
  .new {
    background: var(--btn-x);
    color: #ffffff;
  }
</style>
