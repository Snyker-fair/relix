<script>
  /**
   * The bar at the top of every screen: B with the logo (only the logo on the home
   * screen and the welcome tour, where there's nowhere to go back to), what the
   * screen puts in the middle and the clock. The middle starts where the screens'
   * right side does, so the tabs are right over what they change.
   */
  import Clock from './Clock.svelte'
  import { dispatch } from './input.js'
  import Logo from './Logo.svelte'
  import PadButton from './PadButton.svelte'

  /**
   * @type {{ back?: boolean, boot?: boolean, children?: import('svelte').Snippet, brand?: import('svelte').Snippet }}
   *   brand: what goes next to the logo in its pill ("Getting started")
   */
  let { back = true, boot = false, children, brand } = $props()
</script>

<header class="top">
  {#if back}
    <button class="pill" onclick={() => dispatch('b')}>
      <PadButton name="b" size={30} />
      <Logo size={34} />
    </button>
  {:else}
    <span class="pill brand">
      <Logo size={40} {boot} />
      {@render brand?.()}
    </span>
  {/if}
  <div class="middle">{@render children?.()}</div>
  <Clock />
</header>

<style>
  .top {
    position: absolute;
    top: 52px;
    left: 112px;
    right: 112px;
    height: 76px;
    display: flex;
    align-items: center;
    z-index: 2;
  }
  .pill {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: none;
    height: 60px;
    padding: 0 24px 0 14px;
    border-radius: 999px;
    background: var(--cloud);
    color: var(--ink);
  }
  .pill.brand {
    padding: 0 26px 0 18px;
  }
  /* from here on it's over the screen's right side (752 px) */
  .middle {
    position: absolute;
    left: 640px;
    right: 270px;
    display: flex;
    align-items: center;
  }
  .top :global(.clock) {
    margin-left: auto;
  }
</style>
