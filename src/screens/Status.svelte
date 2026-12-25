<script>
  /**
   * The startup loading and error screens: the home screen's shelf before there's
   * anything on it. The first time, each console stands on it as its games are found,
   * right where it'll be afterwards.
   * The error always offers a way out: A tries again.
   */
  import { untrack } from 'svelte'
  import { PLATFORMS } from '../lib/core/platforms.js'
  import { t } from '../lib/i18n/i18n.svelte.js'
  import ChannelIcon from '../lib/ui/ChannelIcon.svelte'
  import { RELIX } from '../lib/ui/channels.js'
  import HintBar from '../lib/ui/HintBar.svelte'
  import { pushHandler } from '../lib/ui/input.js'
  import { library } from '../lib/ui/library.svelte.js'
  import Logo from '../lib/ui/Logo.svelte'
  import { sound } from '../lib/ui/sound.js'

  const failed = $derived(library.status === 'error')
  /** The consoles with games found so far */
  const found = $derived(PLATFORMS.filter((p) => (library.scans[p.id]?.files.length ?? 0) > 0))
  const done = $derived(library.progress ? library.progress.current / library.progress.total : 0)
  /** With many, the row slides so the last one shows, like on the home screen */
  const offset = $derived(Math.max(0, found.length * 192 - 44 + 224 - 1920))

  // With the list already saved it opens in an instant: the text waits a bit, so it doesn't flash by
  let slow = $state(false)
  $effect(() => {
    const timer = setTimeout(() => untrack(() => (slow = true)), 350)
    return () => clearTimeout(timer)
  })

  $effect(() =>
    pushHandler((action) => {
      if (library.status === 'error' && action === 'a') {
        sound.select()
        library.load()
      }
    }),
  )
</script>

<div class="status">
  <section class="wall" style:--c={RELIX.color} style:--c-ink={RELIX.ink}>
    {#if failed}
      <div class="about">
        <h1>{t('No pude leer tu biblioteca')}</h1>
        <p class="error">{library.error}</p>
      </div>
    {:else if slow || library.progress}
      <div class="about">
        <h1>{t('Desempolvando tus reliquias…')}</h1>
        {#if library.progress}
          <p>
            {t('Escaneando {console} ({n} de {total})', {
              console: library.progress.name,
              n: library.progress.current,
              total: library.progress.total,
            })}
          </p>
        {/if}
      </div>
    {/if}
    <div class="gem"><Logo size={250} wordmark={false} /></div>
    <!-- the board's light edge is how far the scan has got -->
    <div class="board"><i style:transform="scaleX({failed ? 0 : done})"></i></div>
  </section>

  {#if failed}
    <ol>
      <li>{t('Conecta el disco USB a la Xbox.')}</li>
      <li>{t('Revisa que tenga la carpeta')} <code>roms</code> {t('en la raíz.')}</li>
      <li>{t('Presiona')} <strong>A</strong> {t('para volver a intentar.')}</li>
    </ol>
  {:else if library.progress}
    <ul style:transform="translateX({-offset}px)">
      {#each found as p (p.id)}
        <li>
          <span class="tile" style:background={p.color}><ChannelIcon id={p.id} color={p.ink} size={71} /></span>
          <span class="label">{p.shortName}</span>
        </li>
      {/each}
    </ul>
  {/if}
</div>

{#if failed}
  <HintBar hints={[{ button: 'a', label: t('Reintentar') }]} />
{/if}

<style>
  .status {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  .wall {
    position: absolute;
    inset: 0 0 auto;
    height: 452px;
  }
  .about {
    position: absolute;
    left: 112px;
    bottom: 44px;
    width: 1260px;
    animation: fade 240ms ease both;
  }
  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 84px;
    line-height: 1;
    letter-spacing: -0.03em;
    text-wrap: balance;
  }
  p {
    margin: 16px 0 0;
    font-size: 30px;
    font-weight: 700;
    line-height: 1.35;
  }
  .gem {
    position: absolute;
    right: 202px;
    bottom: -34px;
  }
  .board {
    position: absolute;
    left: 0;
    right: 0;
    top: 452px;
    height: 38px;
    background: var(--board);
    border-top: 4px solid var(--board-edge);
  }
  .board i {
    position: absolute;
    left: 0;
    right: 0;
    top: -4px;
    height: 4px;
    background: var(--glint);
    transform-origin: 0 0;
    transition: transform 300ms ease;
  }

  /* the consoles found, where the home screen will have them */
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    position: absolute;
    left: 112px;
    top: 540px;
    display: flex;
    gap: 44px;
    transition: transform 320ms var(--spring);
  }
  ul li {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    width: 148px;
    animation: land 420ms var(--spring) both;
  }
  .tile {
    display: grid;
    place-items: center;
    width: 148px;
    height: 148px;
    border-radius: 30%;
    box-shadow: inset 0 -9px 0 rgb(0 0 0 / 0.1);
  }
  .label {
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 26px;
    line-height: 1.1;
    white-space: nowrap;
  }

  /* what to do when the USB drive can't be read */
  ol {
    position: absolute;
    left: 112px;
    top: 560px;
    margin: 0;
    padding: 0;
    list-style: none;
    counter-reset: step;
    font-size: 32px;
    line-height: 1.4;
  }
  ol li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 0;
    counter-increment: step;
  }
  ol li::before {
    content: counter(step);
    display: grid;
    place-items: center;
    width: 58px;
    height: 58px;
    margin-right: 14px;
    padding-top: 4px;
    border-radius: 18px;
    background: var(--cloud);
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 30px;
    line-height: 1;
  }
  code {
    font-family: var(--font-body);
    font-weight: 700;
    padding: 0 12px 2px;
    border-radius: 10px;
    background: var(--cloud);
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @keyframes land {
    from {
      opacity: 0;
      transform: translateY(-46px);
    }
  }
</style>
