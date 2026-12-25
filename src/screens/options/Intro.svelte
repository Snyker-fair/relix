<script>
  // Options: under the list of sections, what the one on screen is for
  import { t } from '../../lib/i18n/i18n.svelte.js'
  import PadButton from '../../lib/ui/PadButton.svelte'

  /** @type {{ section: string }} */
  let { section } = $props()
</script>

<div class="intro">
  {#if section === 'library'}
    <p>
      {t(
        'Relix guarda la lista de juegos de cada consola para abrir al instante. Escanea una consola cuando agregues o quites juegos de su carpeta: también busca sus portadas y su información.',
      )}
    </p>
  {:else if section === 'consoles'}
    <p>
      {t('Con qué emulador se abre cada consola. Para un juego puntual, en la biblioteca usa')}
      <strong>{t('Y › Abrir con…')}</strong>
    </p>
  {:else if section === 'check'}
    <p>
      {t('Relix revisa tu USB, los emuladores y las BIOS. Si algo falta,')} <PadButton name="a" size={26} />
      {t('abre la guía que explica cómo dejarlo listo.')}
    </p>
    <p>
      {t(
        'Relix solo ve el USB: si pusiste una BIOS dentro del emulador con el Device Portal, aquí sale como aviso aunque funcione.',
      )}
    </p>
  {:else if section === 'covers'}
    <p>
      {t(
        'Relix las busca en libretro, las mismas de RetroArch, y las guarda en el USB junto a las de ES-DE. Si no está seguro de cuál es, te deja elegir. También baja una captura de cada juego.',
      )}
    </p>
  {:else if section === 'preferences'}
    <p>{t('Los cambios se guardan solos, y quedan en el USB con lo demás tuyo.')}</p>
  {:else if section === 'time'}
    <p>{t('Relix cuenta el tiempo de cada juego cuando vuelves de su emulador. Queda en tu USB y no sale de ahí.')}</p>
  {:else}
    <p>
      {t('Tus reliquias, listas para jugar: un lanzador para tus emuladores en la Xbox que lee tu USB como lo deja ES-DE.')}
    </p>
  {/if}
</div>

<style>
  .intro {
    margin-top: 22px;
    padding-top: 20px;
    border-top: 2px solid color-mix(in oklab, var(--wall-ink) 28%, transparent);
  }
  p {
    margin: 0 0 12px;
    font-size: 24px;
    line-height: 1.38;
    color: var(--wall-soft);
    text-wrap: pretty;
  }
  p :global(.pad) {
    vertical-align: -4px;
    margin: 0 2px;
  }
  strong {
    color: var(--wall-ink);
  }
</style>
