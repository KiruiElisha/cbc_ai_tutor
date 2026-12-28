<script>
  import { t, tf } from '../../lib/i18n.js'

  let { challenge, locked, onwin, onnote } = $props()
  let hand = $state([])
  const total = $derived(hand.reduce((a, b) => a + b, 0))

  function changed() {
    if (total === challenge.price) onwin()
    else if (total > challenge.price) onnote(tf('You have KES {n}. That is too much: tap some money to take it back.', { n: total }))
    else onnote(tf('You have KES {n}.', { n: total }))
  }
  const give = (c) => (hand.push(c), changed())
  const back = (i) => (hand.splice(i, 1), changed())
</script>

{#snippet cash(c)}<span class="cash" class:note={c >= 50}>{c}</span>{/snippet}

<div class="counter" aria-label={t('Money you are paying')}>
  {#each hand as c, i}<button onclick={() => back(i)} disabled={locked} aria-label="{t('Take back')} KES {c}">{@render cash(c)}</button>{:else}<span class="empty-hand">{t('Tap the money below to pay.')}</span>{/each}
</div>
<div class="total">KES {total}</div>
<div class="purse">
  {#each challenge.cash as c}<button onclick={() => give(c)} disabled={locked || hand.length >= 24} aria-label="KES {c}">{@render cash(c)}</button>{/each}
</div>

<style>
  .counter, .purse { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .counter { min-height: 76px; padding: 10px; border-radius: 14px; background: rgb(0 0 0 / 0.22); align-content: center; }
  .purse { justify-content: center; }
  .empty-hand { opacity: 0.85; padding: 0 6px; }
  button { border: 0; background: none; padding: 0; cursor: pointer; font: inherit; }
  button:disabled { cursor: default; }
  .purse button:disabled { opacity: 0.45; }
  .cash { display: grid; place-items: center; width: 54px; height: 54px; border-radius: 50%; font: 700 1.15rem/1 var(--display); color: #1f1300; background: #e6b84c; box-shadow: inset 0 0 0 4px #c8922a; }
  .cash.note { width: 86px; height: 50px; border-radius: 7px; background: #d9efe0; color: #0f3d2a; box-shadow: inset 0 0 0 3px #7fb894; }
  .total { font: 700 2.2rem/1 var(--display); text-align: center; }
</style>
