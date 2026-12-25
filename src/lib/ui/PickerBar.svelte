<script>
  /**
   * The title of a screen that goes through several games (their covers, their file
   * names, their information) or consoles (their guides): what it does, which one it's
   * on and LB / RB to change.
   */
  import { t } from '../i18n/i18n.svelte.js'
  import { dispatch } from './input.js'
  import PadButton from './PadButton.svelte'
  import TopBar from './TopBar.svelte'

  /**
   * many: LB / RB change the game (or what previous and next say)
   * @type {{ title: string, index?: number, total?: number, many?: boolean, previous?: string, next?: string }}
   */
  let { title, index = 0, total = 0, many = false, previous = t('Juego anterior'), next = t('Juego siguiente') } = $props()
</script>

<TopBar>
  <div class="title-pill">
    <h2>{title}</h2>
    {#if many}
      <button onclick={() => dispatch('lb')} aria-label={previous}><PadButton name="lb" size={30} /></button>
    {/if}
    {#if total > 0}<span>{t('{n} de {total}', { n: index + 1, total })}</span>{/if}
    {#if many}
      <button onclick={() => dispatch('rb')} aria-label={next}><PadButton name="rb" size={30} /></button>
    {/if}
  </div>
</TopBar>

<style>
  .title-pill {
    display: flex;
    align-items: center;
    gap: 14px;
    white-space: nowrap;
  }
  h2 {
    margin: 0 18px 0 0;
    padding-top: 4px;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 40px;
    line-height: 1.1;
  }
  span {
    font-weight: 700;
    font-size: 25px;
    color: var(--ink-soft);
  }
</style>
