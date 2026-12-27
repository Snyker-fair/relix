<script>
  /**
   * The library's focused game on its board: its box and, behind it, its screenshot
   * (or fan art) in a frame, with ES-DE's logo if there is one. No videos: they cost
   * more memory and smoothness than Relix can spare.
   */
  import { standBoxes } from '../core/boxes.js'
  import { gamePlatform } from '../core/platforms.js'
  import { t } from '../i18n/i18n.svelte.js'
  import { brokenMedia, usableMedia } from './activity.svelte.js'
  import CoverArt from './CoverArt.svelte'

  /**
   * @type {{ game: any, favorite?: boolean, height?: number, thumb?: boolean }}
   *   height: the tallest box; thumb: the box's thumbnail, if a big one isn't needed
   */
  let { game, favorite = false, height = 300, thumb = false } = $props()

  const platform = $derived(gamePlatform(game))
  const shot = $derived(usableMedia(game.background))
  const logo = $derived(usableMedia(game.logo))
  // With its screenshot behind, a landscape box (SNES, N64) doesn't cover it all
  const box = $derived(standBoxes([platform], { width: shot ? 262 : 420, height, gap: 0 })[0])
</script>

<div class="display" style:height="{height}px">
  {#if shot}
    <div class="frame">
      <img class="shot" src={shot} alt="" decoding="async" onerror={() => brokenMedia.add(shot)} />
      {#if logo}
        <span class="shade"></span>
        <img class="logo" src={logo} alt="" onerror={() => brokenMedia.add(logo)} />
      {/if}
    </div>
  {/if}
  <div class="box">
    <CoverArt {game} {platform} width={box.w} height={box.h} {thumb} />
    {#if favorite}<span class="heart" aria-label={t('Favorito')}>♥</span>{/if}
  </div>
</div>

<style>
  .display {
    position: relative;
    width: 528px;
  }
  .box {
    position: absolute;
    left: 0;
    bottom: 0;
    border-radius: 10px;
    box-shadow: 12px 0 20px -10px rgb(0 0 0 / 0.45);
    animation: drop 300ms var(--spring) both;
  }
  .frame {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 392px;
    height: 292px;
    padding: 12px 12px 0;
    overflow: hidden;
    border-radius: 14px 14px 0 0;
    background: var(--cloud);
    animation: drop 300ms 40ms var(--spring) both;
  }
  .shot {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 6px 6px 0 0;
    object-fit: cover;
  }
  /* the logo reads on any image: a shade under it */
  .shade {
    position: absolute;
    inset: auto 12px 0;
    height: 130px;
    background: linear-gradient(transparent, rgb(0 0 0 / 0.6));
  }
  .logo {
    position: absolute;
    right: 28px;
    bottom: 16px;
    max-width: 190px;
    max-height: 92px;
    object-fit: contain;
    object-position: right bottom;
    filter: drop-shadow(0 3px 8px rgb(0 0 0 / 0.6));
  }
  .heart {
    position: absolute;
    right: -16px;
    top: -16px;
    display: grid;
    place-items: center;
    width: 50px;
    height: 50px;
    padding-top: 2px;
    border-radius: 50%;
    background: var(--pop);
    color: #ffffff;
    font-size: 27px;
    line-height: 1;
    box-shadow: 0 0 0 5px #ffffff;
  }
  /* it's put on the board: it comes down and settles */
  @keyframes drop {
    from {
      opacity: 0;
      transform: translateY(-22px);
    }
  }
</style>
