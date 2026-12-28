<script>
  import { back } from '../lib/router.svelte.js'
  import { t } from '../lib/i18n.js'

  import Icon from './Icon.svelte'

  let { title = '', backTo = null, children } = $props()
</script>

<header class="topbar">
  {#if backTo !== null}
    <button class="icon-btn" aria-label={t('Back')} onclick={() => back(backTo)}><Icon name="back" /></button>
  {/if}
  <div class="title">{title}</div>
  {@render children?.()}
</header>
