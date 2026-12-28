<script>
  // Mangoes into a basket for the youngest; bundles of ten sticks and single sticks after that.
  import { t, tf } from '../../lib/i18n.js'

  let { challenge, locked, onwin, onnote } = $props()
  let inside = $state(Array(challenge.tens ? 0 : 10).fill(false))
  let tens = $state(0)
  let ones = $state(0)
  const total = $derived(challenge.tens ? tens * 10 + ones : inside.filter(Boolean).length)

  function changed() {
    if (total === challenge.target) onwin()
    else if (challenge.tens) onnote(tf('You have {a} tens and {b} ones: {n}.', { a: tens, b: ones, n: total }))
    else onnote(tf('{n} in the basket.', { n: total }))
  }
  function move(i) {
    if (locked) return
    inside[i] = !inside[i]
    changed()
  }
  function add(ten, by) {
    if (locked) return
    if (ten) tens = Math.min(9, Math.max(0, tens + by))
    else ones = Math.min(9, Math.max(0, ones + by))
    changed()
  }
</script>

{#if challenge.tens}
  <div class="bench">
    {#each [[true, tens, 'Tens'], [false, ones, 'Ones']] as [ten, many, label]}
      <div class="col">
        <b>{t(label)}</b>
        <div class="sticks" aria-label="{many}">
          {#each Array(many) as _}<i class:bundle={ten}></i>{/each}
        </div>
        <div class="row" style="justify-content: center">
          <button class="step" onclick={() => add(ten, -1)} disabled={locked || !many} aria-label="{t(label)} −1">−</button>
          <button class="step" onclick={() => add(ten, 1)} disabled={locked || many === 9} aria-label="{t(label)} +1">+</button>
        </div>
      </div>
    {/each}
    <div class="total" aria-hidden="true">{total}</div>
  </div>
{:else}
  <div class="tray">
    {#each inside as gone, i}
      <button class="mango" class:gone onclick={() => move(i)} disabled={locked} aria-label="{t('Mango')} {i + 1}" aria-pressed={gone}>🥭</button>
    {/each}
  </div>
  <div class="basket"><span aria-hidden="true">{#each inside.filter(Boolean) as _}🥭{/each}</span><b>{total}</b></div>
{/if}

<style>
  .tray { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; justify-items: center; }
  .mango { font-size: 2.1rem; width: 100%; max-width: 64px; aspect-ratio: 1; border: 0; border-radius: 14px; background: rgb(255 255 255 / 0.12); cursor: pointer; }
  .mango.gone { font-size: 0; background: none; box-shadow: inset 0 0 0 2px rgb(255 255 255 / 0.3); }
  .basket { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 74px; padding: 10px 18px; font-size: 1.5rem; background: #b9742c; border-radius: 10px 10px 34px 34px; border-top: 8px solid #efc27a; }
  .basket b { font: 700 2.4rem/1 var(--display); }
  .bench { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  .col { display: grid; gap: 10px; text-align: center; }
  .sticks { height: 92px; display: flex; flex-wrap: wrap; gap: 4px; justify-content: center; align-content: flex-end; border-bottom: 3px solid rgb(255 255 255 / 0.5); padding-bottom: 4px; }
  .sticks i { width: 6px; height: 40px; border-radius: 3px; background: #efc27a; }
  .sticks i.bundle { width: 18px; background: linear-gradient(#b8211a, #b8211a) center / 100% 7px no-repeat, repeating-linear-gradient(90deg, #efc27a 0 3px, #cf9440 3px 4.5px); }
  .step { width: 52px; height: 48px; border-radius: 14px; border: 2px solid rgb(255 255 255 / 0.55); background: none; color: #fff; font-size: 1.5rem; font-weight: 700; cursor: pointer; }
  .step:disabled { opacity: 0.35; }
  .total { font: 700 3.2rem/1 var(--display); grid-column: 1 / -1; text-align: center; }
</style>
