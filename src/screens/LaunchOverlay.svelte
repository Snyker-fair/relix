<script>
  /**
   * What shows while the Xbox opens the emulator: the game's box, taken out of the
   * shelf, on a wall in its console's color.
   */
  import { fitBox } from '../lib/core/boxes.js'
  import { mode } from '../lib/core/bridge.js'
  import { gamePlatform } from '../lib/core/platforms.js'
  import { t } from '../lib/i18n/i18n.svelte.js'
  import CoverArt from '../lib/ui/CoverArt.svelte'
  import HintBar from '../lib/ui/HintBar.svelte'
  import { pushHandler } from '../lib/ui/input.js'
  import { sound } from '../lib/ui/sound.js'

  /**
   * @type {{ game: any, uri: string, emulatorName: string, note?: string, onClose: () => boolean }}
   *   note: something to know before playing (how to change discs, for a game on several)
   *   onClose: whether it closed (not while the Xbox is switching to the emulator)
   */
  let { game, uri, emulatorName, note = '', onClose } = $props()

  const platform = $derived(gamePlatform(game))
  const box = $derived(fitBox(platform.coverAspect, 640, 620))

  $effect(() =>
    pushHandler((action) => {
      // Only B, the one the bar shows: A is the button that opened the game, and
      // pressing it twice would cancel it. While the Xbox switches to the emulator B
      // can't close it: the sound says the button was heard
      if (action !== 'b') return
      if (onClose()) sound.back()
      else sound.error()
    }),
  )
  // On the Xbox, Relix stays in the background while the emulator runs and the
  // console opens it again with launchOnExit=relix:. The shell reports it with the
  // 'resumed' event and App.svelte closes this overlay.
</script>

<div
  class="overlay wall"
  role="dialog"
  aria-modal="true"
  aria-label={t('Abriendo {game}', { game: game.name })}
  style:--c={platform.color}
  style:--c-ink={platform.ink}
>
  <div class="stand">
    <div class="box"><CoverArt {game} {platform} width={box.w} height={box.h} /></div>
    <div class="text">
      <p class="opening">{t('Abriendo {emulator}', { emulator: emulatorName })}</p>
      <h1 class:long={game.name.length > 24} class:longer={game.name.length > 48}>{game.name}</h1>
      {#if mode === 'browser'}
        <p>
          {t(
            'Esto es una vista previa en el navegador. En la Xbox, Relix abriría esta dirección y la consola volvería aquí al cerrar el emulador:',
          )}
        </p>
        <code>{uri}</code>
      {:else}
        <p>{t('Al cerrar el emulador vuelves aquí.')}</p>
      {/if}
      {#if note}<p class="note">{note}</p>{/if}
    </div>
  </div>
  <div class="board">{platform.name}</div>

  <HintBar hints={[{ button: 'b', label: t('Volver') }]} />
</div>

<style>
  .overlay {
    position: absolute;
    inset: 0;
    z-index: 10;
    /* the button bar is on the wall too: in its ink */
    --ink-soft: var(--wall-ink);
    --ink: var(--wall-ink);
    animation: fade 160ms ease both;
  }
  .stand {
    position: absolute;
    left: 112px;
    right: 112px;
    bottom: 236px;
    display: flex;
    align-items: flex-end;
    gap: 80px;
  }
  /* it comes out of the shelf: up and a bit towards you */
  .box {
    flex: none;
    border-radius: 14px;
    animation: take-out 620ms var(--spring) both;
  }
  .text {
    flex: 1;
    min-width: 0;
    padding-bottom: 44px;
    animation: name-in 320ms 60ms var(--spring) both;
  }
  p {
    max-width: 1000px;
    margin: 0;
    font-weight: 600;
    font-size: 28px;
    line-height: 1.45;
  }
  .opening {
    font-weight: 700;
    font-size: 34px;
    line-height: 1.2;
  }
  h1 {
    margin: 6px 0 24px;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 116px;
    line-height: 0.95;
    letter-spacing: -0.03em;
    text-wrap: balance;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
    padding-bottom: 0.1em;
  }
  h1.long {
    font-size: 84px;
  }
  h1.longer {
    font-size: 60px;
  }
  /* how to change discs: what's left to know before playing */
  .note {
    width: fit-content;
    margin-top: 24px;
    padding: 16px 24px 18px;
    border-radius: 18px;
    background: var(--cloud);
    color: var(--note-ink);
    font-weight: 700;
    font-size: 26px;
    line-height: 1.4;
    --note-ink: #23304a;
  }
  :global(:root[data-theme='dark']) .note {
    --note-ink: #eef2fa;
  }
  code {
    display: block;
    margin-top: 16px;
    padding: 14px 20px 16px;
    border-radius: 14px;
    background: color-mix(in oklab, var(--wall-ink) 14%, var(--wall));
    font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
    font-size: 22px;
    line-height: 1.45;
    word-break: break-all;
  }
  .board {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 190px;
    height: 46px;
    display: flex;
    align-items: center;
    padding: 3px 112px 0;
    background: var(--board);
    border-top: 4px solid var(--board-edge);
    color: #ffffff;
    font-weight: 700;
    font-size: 25px;
    line-height: 1.2;
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @keyframes name-in {
    from {
      opacity: 0;
      transform: translateX(-24px);
    }
  }
  @keyframes take-out {
    from {
      transform: none;
      box-shadow: 10px 0 18px -10px rgb(0 0 0 / 0.35);
    }
    to {
      transform: translateY(-34px) rotate(-3deg) scale(1.03);
      box-shadow: 22px 40px 50px -22px rgb(0 0 0 / 0.55);
    }
  }
</style>
