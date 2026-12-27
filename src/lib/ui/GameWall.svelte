<script>
  /**
   * The wall of what's done to one game (its cover, its name, its information): in
   * its console's color, with its box on the board.
   */
  import { fitBox } from '../core/boxes.js'
  import { gamePlatform } from '../core/platforms.js'
  import CoverArt from './CoverArt.svelte'
  import WallColumn from './WallColumn.svelte'

  /** @type {{ game: any, children?: import('svelte').Snippet }} */
  let { game, children } = $props()

  const platform = $derived(gamePlatform(game))
  const box = $derived(fitBox(platform.coverAspect, 420, platform.boxHeight < 0.8 ? 250 : 300))
</script>

<WallColumn color={platform.color} ink={platform.ink} title={game.name} label={platform.name} {children}>
  {#snippet stand()}
    {#key game.id}
      <div class="box"><CoverArt {game} {platform} width={box.w} height={box.h} /></div>
    {/key}
  {/snippet}
</WallColumn>

<style>
  .box {
    border-radius: 12px;
    box-shadow: 12px 0 20px -10px rgb(0 0 0 / 0.4);
    animation: drop 300ms var(--spring) both;
  }
  @keyframes drop {
    from {
      opacity: 0;
      transform: translateY(-22px);
    }
  }
</style>
