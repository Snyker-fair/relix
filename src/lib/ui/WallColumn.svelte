<script>
  /**
   * The wall on the left of a screen about one thing (a game, a console, the first
   * steps): what stands on its board, a label on the board's edge and, below, the
   * name and what the screen says about it.
   *
   * @type {{
   *   color: string,
   *   ink: string,
   *   title: string,
   *   label?: string,
   *   stand: import('svelte').Snippet,
   *   children?: import('svelte').Snippet,
   * }}
   */
  let { color, ink, title, label = '', stand, children } = $props()
</script>

<section class="wall column" style:--c={color} style:--c-ink={ink}>
  <div class="stand">{@render stand()}</div>
  <div class="board"><span>{label}</span></div>
  {#key title}
    <div class="about">
      <h1 class:short={title.length <= 14} class:long={title.length > 19} class:longer={title.length > 44}>{title}</h1>
      {@render children?.()}
    </div>
  {/key}
</section>

<style>
  .column {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 688px;
  }
  .stand {
    position: absolute;
    left: 112px;
    top: 152px;
    width: 528px;
    height: 300px;
    display: flex;
    align-items: flex-end;
  }
  .board {
    position: absolute;
    left: 0;
    right: 0;
    top: 452px;
    height: 38px;
    display: flex;
    align-items: center;
    padding: 2px 40px 0 112px;
    background: var(--board);
    border-top: 4px solid var(--board-edge);
    color: #ffffff;
    font-weight: 700;
    font-size: 22px;
    line-height: 1.3;
    transition:
      background-color 420ms ease,
      border-color 420ms ease;
  }
  .about {
    position: absolute;
    left: 112px;
    top: 512px;
    bottom: 56px;
    width: 528px;
    display: flex;
    flex-direction: column;
    animation: about-in 260ms var(--spring) both;
  }
  h1 {
    flex: none;
    margin: 0;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 54px;
    line-height: 1;
    letter-spacing: -0.02em;
    text-wrap: balance;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    padding-bottom: 0.12em;
  }
  h1.short {
    font-size: 68px;
  }
  h1.long {
    font-size: 43px;
  }
  h1.longer {
    font-size: 33px;
  }
  @keyframes about-in {
    from {
      opacity: 0;
      transform: translateY(14px);
    }
  }

  /* what the screens put below the name: text… */
  .about > :global(p) {
    margin: 8px 0 0;
    font-weight: 600;
    font-size: 26px;
    line-height: 1.4;
    text-wrap: pretty;
  }
  .about > :global(p.small) {
    margin-top: 14px;
    font-size: 23px;
  }
  /* …a name for a thing ("File") and the thing… */
  .about > :global(p.what) {
    margin-top: 14px;
    font-weight: 700;
    font-size: 23px;
    line-height: 1.25;
    color: var(--wall-soft);
  }
  .about > :global(.thing) {
    margin: 4px 0 0;
    padding: 9px 16px 10px;
    border-radius: 12px;
    background: var(--cloud);
    color: var(--ink);
    font-weight: 700;
    font-size: 23px;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  /* …and, at the bottom, what's asked or where something comes from */
  .about > :global(p.ask) {
    margin-top: auto;
    padding-top: 14px;
    font-size: 25px;
  }
  .about :global(.pad) {
    vertical-align: -5px;
  }
</style>
