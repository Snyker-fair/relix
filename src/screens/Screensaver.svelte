<script>
  /**
   * The screensaver: after a few minutes without touching the controller
   * (Options › Preferences), your games one after another, with a slow pan. The
   * ones you play and the ones waiting to be picked back up come up more often
   * (core/saverOrder.js), and all of them show before any repeats.
   *
   *   - fan art: full screen
   *   - a screenshot or title screen: framed on the shelf at night, with its box in
   *     front (they're usually small and would look blurry full screen)
   *   - without backgrounds: the boxes; without covers, it only dims
   *
   *   A  play the one on screen        any other button  back
   */
  import { untrack } from 'svelte'
  import { fade } from 'svelte/transition'
  import { fitBox } from '../lib/core/boxes.js'
  import { getPlatform } from '../lib/core/platforms.js'
  import { saverOrder } from '../lib/core/saverOrder.js'
  import { t } from '../lib/i18n/i18n.svelte.js'
  import { usableMedia } from '../lib/ui/activity.svelte.js'
  import Clock from '../lib/ui/Clock.svelte'
  import CoverArt from '../lib/ui/CoverArt.svelte'
  import { pushHandler } from '../lib/ui/input.js'
  import { library } from '../lib/ui/library.svelte.js'
  import Logo from '../lib/ui/Logo.svelte'
  import PadButton from '../lib/ui/PadButton.svelte'

  /** @type {{ onPlay: (game: any) => void, onClose: () => void }} */
  let { onPlay, onClose } = $props()

  /** How long each game stays on screen */
  const SLIDE_MS = 9000

  /** Your games in order: what you play and what waits for you more often @param {any[]} list */
  const shuffle = (list) =>
    saverOrder(list, {
      playtime: library.playtime,
      lastPlayed: library.lastPlayed,
      now: Date.now(),
      skip: library.comebackSkipped,
    })

  // It's put together once, when it appears
  const pool = untrack(() => {
    const withBackground = library.all.filter((g) => usableMedia(g.background))
    if (withBackground.length > 0) return { mode: 'background', games: shuffle(withBackground) }
    const withCover = library.all.filter((g) => g.cover)
    return { mode: withCover.length > 0 ? 'cover' : 'dim', games: shuffle(withCover) }
  })

  let index = $state(0)
  const game = $derived(pool.games.length > 0 ? pool.games[index % pool.games.length] : null)
  const platform = $derived(game ? getPlatform(game.system) : null)
  const logo = $derived(usableMedia(game?.logo))
  const full = $derived(game?.backgroundKind === 'fanart')

  $effect(() => {
    if (pool.games.length < 2) return
    const timer = setInterval(() => index++, SLIDE_MS)
    return () => clearInterval(timer)
  })

  // The next image is requested in advance, so it comes in without jumps
  $effect(() => {
    const next = pool.games[(index + 1) % Math.max(1, pool.games.length)]
    const src = next && (pool.mode === 'background' ? next.background : next.cover)
    if (src) new Image().src = src
  })

  $effect(() =>
    pushHandler((action) => {
      if (action === 'a' && game) onPlay(game)
      else onClose()
    }),
  )
</script>

<div class="saver" role="presentation" onclick={onClose} transition:fade={{ duration: 500 }}>
  {#if game && platform && pool.mode !== 'dim'}
    {#key index}
      <!-- The new one comes in under the previous one, which fades on top: a
           clean crossfade, without going through black -->
      <div class="slide" out:fade={{ duration: 1400 }} style:--c={platform.color}>
        {#if full}
          <img class="pan" class:alt={index % 2 === 1} src={game.background} alt="" />
          <div class="shade"></div>
        {:else}
          <div class="night"></div>
          <div class="stand">
            {#if pool.mode === 'background'}
              {@const box = fitBox(platform.coverAspect, 330, 400)}
              {#if game.cover}
                <div class="box front"><CoverArt {game} {platform} width={box.w} height={box.h} /></div>
              {/if}
              <div class="frame">
                <div class="picture"><img class="pan" class:alt={index % 2 === 1} src={game.background} alt="" /></div>
              </div>
            {:else}
              {@const box = fitBox(platform.coverAspect, 720, 700)}
              <div class="box alone"><CoverArt {game} {platform} width={box.w} height={box.h} /></div>
            {/if}
          </div>
          <div class="board"></div>
        {/if}
        <div class="caption">
          {#if logo}
            <img class="logo" src={logo} alt={game.name} />
          {:else}
            <h1 class:long={game.name.length > 22}>{game.name}</h1>
          {/if}
          <p>{platform.name}{game.year ? `, ${game.year}` : ''}</p>
        </div>
      </div>
    {/key}
  {:else}
    <div class="dim"><Logo size={70} /></div>
  {/if}

  <div class="clock"><Clock /></div>
  <div class="hints">
    {#if game}<span><PadButton name="a" size={34} /> {t('Jugar')}</span>{/if}
    <span class="soft">{t('Cualquier botón para volver')}</span>
  </div>
</div>

<style>
  .saver {
    position: absolute;
    inset: 0;
    z-index: 40;
    overflow: hidden;
    background: #10151f;
    color: #ffffff; /* always dark: it doesn't follow the theme */
    cursor: none;
  }
  .slide {
    position: absolute;
    inset: 0;
  }
  /* slow pan (Ken Burns effect); the odd ones go the other way */
  .pan {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    animation: pan 12s linear both;
  }
  .pan.alt {
    animation-name: pan-alt;
  }
  @keyframes pan {
    from {
      transform: scale(1.04) translate(-1.2%, -0.8%);
    }
    to {
      transform: scale(1.14) translate(1.2%, 0.8%);
    }
  }
  @keyframes pan-alt {
    from {
      transform: scale(1.14) translate(1.2%, -0.6%);
    }
    to {
      transform: scale(1.04) translate(-1.2%, 0.6%);
    }
  }

  /* the console's wall with the lights off, but for the lamp over the shelf */
  .night {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(1100px 820px at 68% 30%, color-mix(in oklab, var(--c) 34%, transparent), transparent),
      color-mix(in oklab, var(--c) 26%, #0a0d16);
  }
  .board {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 128px;
    height: 36px;
    background: color-mix(in oklab, var(--c) 30%, black);
    border-top: 4px solid color-mix(in oklab, var(--c) 62%, black);
  }
  .stand {
    position: absolute;
    right: 112px;
    bottom: 164px;
    display: flex;
    align-items: flex-end;
  }
  .frame {
    width: 960px;
    height: 730px;
    padding: 14px 14px 0;
    border-radius: 14px 14px 0 0;
    background: #e9eef6;
    box-shadow: 0 0 60px -10px rgb(0 0 0 / 0.6);
  }
  .picture {
    position: relative;
    height: 100%;
    overflow: hidden;
    border-radius: 6px 6px 0 0;
  }
  .box {
    flex: none;
    border-radius: 12px;
    box-shadow: 14px 0 34px -14px rgb(0 0 0 / 0.7);
  }
  .box.front {
    z-index: 1;
    margin-right: -120px;
  }
  .box.alone {
    margin-right: 90px;
  }

  .shade {
    position: absolute;
    inset: 0;
    background:
      linear-gradient(0deg, rgb(10 14 22 / 0.8) 0%, transparent 45%),
      linear-gradient(90deg, rgb(10 14 22 / 0.5) 0%, transparent 50%);
  }
  .caption {
    position: absolute;
    left: 112px;
    bottom: 200px;
    max-width: 520px;
  }
  .caption h1 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 76px;
    line-height: 1;
    letter-spacing: -0.02em;
    text-wrap: balance;
    text-shadow: 0 6px 24px rgb(0 0 0 / 0.5);
  }
  .caption h1.long {
    font-size: 56px;
  }
  .logo {
    display: block;
    max-width: 500px;
    max-height: 220px;
    object-fit: contain;
    object-position: left bottom;
    filter: drop-shadow(0 6px 18px rgb(0 0 0 / 0.55));
  }
  .caption p {
    margin: 18px 0 0;
    font-weight: 700;
    font-size: 28px;
    line-height: 1.2;
    color: rgb(255 255 255 / 0.86);
  }
  .clock {
    position: absolute;
    top: 52px;
    right: 112px;
    height: 76px;
    display: flex;
    align-items: center;
    text-shadow: 0 2px 12px rgb(0 0 0 / 0.5);
  }
  .clock :global(.date) {
    color: rgb(255 255 255 / 0.8);
  }
  .hints {
    position: absolute;
    left: 112px;
    bottom: 60px;
    display: flex;
    align-items: center;
    gap: 36px;
    font-weight: 700;
    font-size: 26px;
  }
  .hints span {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .hints .soft {
    opacity: 0.7;
  }
  .dim {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    opacity: 0.5;
  }
  .dim :global(.word) {
    color: #ffffff; /* always dark: it doesn't follow the theme */
  }
</style>
