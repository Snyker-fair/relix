<script>
  /**
   * A game's box: whole and with its console's shape (PS1 square, SNES landscape,
   * PSP tall). If there's no image, a temporary one is drawn with the console's
   * color, varying the tone and the decoration by the name (each game looks different).
   *
   *   width           the width; the height comes from the shape
   *   width + height  the most it can take: the box is as big as it fits
   *   tile            for lists with games from several consoles: every tile is the
   *                   same size, with a band in its console's color and the whole
   *                   box below (width and height are the tile's)
   *   thumb           use the thumbnail (grids and lists) instead of the original
   */
  import { CASE_ASPECT, fitBox } from '../core/boxes.js'
  import ChannelIcon from './ChannelIcon.svelte'

  /**
   * @type {{
   *   game: any, platform: any, width?: number, height?: number,
   *   showTitle?: boolean, thumb?: boolean, tile?: boolean,
   * }}
   */
  let { game, platform, width = 172, height, showTitle = true, thumb = false, tile = false } = $props()

  /** The image that didn't load; if the URL changes, it tries again */
  let failedSrc = $state('')
  /** The image already showing (while it loads, the color cover stays underneath) */
  let loadedSrc = $state('')
  /** Its shape isn't its console's (a Japanese Super Famicom box stands up): it's shown whole, not cropped */
  let odd = $state(false)
  const src = $derived((thumb ? (game.thumb ?? game.cover) : game.cover) ?? '')
  const showImage = $derived(src !== '' && src !== failedSrc)

  const aspect = $derived(platform.coverAspect ?? CASE_ASPECT)
  // Inside a tile the box never gets taller than a DVD case: what's left on top is the band
  const size = $derived(tile ? fitBox(aspect, width, width / CASE_ASPECT) : fitBox(aspect, width, height))
  /** The band over the box, in a tile */
  const band = $derived(tile ? (height ?? 0) - size.h : 0)
  const radius = $derived(Math.round(Math.min(14, Math.max(6, size.w * 0.05))))

  /** A simple, stable hash of the name */
  function hash(/** @type {string} */ str) {
    let h = 2166136261
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i)
      h = Math.imul(h, 16777619)
    }
    return h >>> 0
  }

  const seed = $derived(hash(game.name))
  // Mixes the console's color with white or ink depending on the hash
  const shade = $derived((seed % 5) * 9 - 18) // -18..+18
  const bg = $derived(
    shade >= 0
      ? `color-mix(in oklab, ${platform.color}, white ${shade}%)`
      : `color-mix(in oklab, ${platform.color}, ${platform.ink} ${-shade}%)`,
  )
  const blobX = $derived(20 + (seed % 60))
  const blobY = $derived(10 + ((seed >> 6) % 40))
  const blobSize = $derived(55 + ((seed >> 12) % 35))
  // From the sofa, 20 px at least; a very long name is cut after six lines
  const titleSize = $derived(Math.max(20, Math.round(size.w / (game.name.length > 22 ? 9.5 : 7.5))))

  /** @param {Event} event */
  function loaded(event) {
    const img = /** @type {HTMLImageElement} */ (event.currentTarget)
    const ratio = img.naturalWidth / img.naturalHeight / aspect
    odd = ratio < 0.84 || ratio > 1.19
    loadedSrc = src
  }
</script>

{#snippet box()}
  <div
    class="cover"
    style:width="{size.w}px"
    style:height="{size.h}px"
    style:border-radius="{radius}px"
    style:--bg={bg}
    style:--box-ink={platform.ink}
  >
    {#if !showImage || loadedSrc !== src}
      <div class="blob" style:left="{blobX}%" style:top="{blobY}%" style:width="{blobSize}%"></div>
      {#if !tile}
        <div class="icon"><ChannelIcon id={platform.id} color={platform.ink} size={Math.min(size.w, size.h) * 0.24} /></div>
      {/if}
      {#if showTitle}
        <p class="title" style:font-size="{titleSize}px">{game.name}</p>
      {/if}
    {/if}
    {#if showImage}
      <img
        {src}
        alt={game.name}
        decoding="async"
        class:loaded={loadedSrc === src}
        class:odd
        onload={loaded}
        onerror={() => (failedSrc = src)}
      />
    {/if}
  </div>
{/snippet}

{#if tile}
  <div
    class="tile"
    style:width="{width}px"
    style:height="{height}px"
    style:--c={platform.color}
    style:color={platform.ink}
  >
    <!-- low boxes leave a tall band: its console's icon has room to be big -->
    <span class="band" class:tall={band > 70} style:height="{band}px">
      <ChannelIcon id={platform.id} color="currentColor" size={band > 70 ? Math.min(60, band * 0.46) : 24} />
      <span>{platform.shortName}</span>
    </span>
    {@render box()}
  </div>
{:else}
  {@render box()}
{/if}

<style>
  .cover {
    position: relative;
    flex: none;
    overflow: hidden;
    background: var(--bg);
    color: var(--box-ink);
  }
  /* the box's spine: a fold on the left, like a case's, and a thin edge */
  .cover::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: linear-gradient(90deg, rgb(255 255 255 / 0.3) 0 1.2%, rgb(0 0 0 / 0.2) 2.4%, transparent 5%);
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.1);
    pointer-events: none;
  }
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    opacity: 0;
    transition: opacity 180ms ease;
  }
  img.loaded {
    opacity: 1;
  }
  img.odd {
    object-fit: contain;
  }
  .blob {
    position: absolute;
    aspect-ratio: 1;
    border-radius: 50%;
    background: rgb(255 255 255 / 0.28);
    transform: translate(-50%, -50%);
  }
  .icon {
    position: absolute;
    top: 9%;
    left: 10%;
    opacity: 0.55;
  }
  .title {
    position: absolute;
    left: 10%;
    right: 8%;
    bottom: 8%;
    margin: 0;
    font-family: var(--font-display);
    font-weight: 800;
    line-height: 1;
    letter-spacing: -0.01em;
    text-align: left;
    text-wrap: balance;
    display: -webkit-box;
    -webkit-line-clamp: 6;
    line-clamp: 6;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* ── A tile in a list with several consoles ── */
  .tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    overflow: hidden;
    border-radius: 9px;
    background: var(--c);
  }
  .tile .cover {
    border-radius: 0 !important;
  }
  .band {
    display: flex;
    align-items: center;
    align-self: stretch;
    gap: 8px;
    padding: 0 10px;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 20px;
    line-height: 1;
    white-space: nowrap;
  }
  .band span {
    padding-top: 3px;
  }
  .band.tall {
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 4px;
    padding: 0 14px;
    font-size: 24px;
  }
</style>
