<script>
  import { t } from '../../lib/i18n.js'

  let { challenge, locked, onwin, onnote } = $props()
  // Starts away from the answer, on the hour.
  let minutes = $state((((challenge.hour + 4) % 12) + 1) * 60)
  const hour = $derived((Math.floor(minutes / 60) + 11) % 12 + 1)
  const minute = $derived(minutes % 60)
  const shown = $derived(`${hour}:${String(minute).padStart(2, '0')}`)

  function turn(by) {
    minutes = (minutes + by + 720) % 720
    if (hour === challenge.hour && minute === challenge.minute) onwin()
    else onnote('')
  }
  const steps = [['The short hand', 'hour', 60], ['The long hand', 'minute', 5]]
</script>

<div class="wrap">
  <svg viewBox="-100 -100 200 200" role="img" aria-label="{t('The clock shows')} {shown}">
    <circle r="96" fill="#fff" stroke="#efc27a" stroke-width="7" />
    {#each Array(12) as _, i}
      {@const a = ((i + 1) * Math.PI) / 6}
      <text x={76 * Math.sin(a)} y={-76 * Math.cos(a)} text-anchor="middle" dominant-baseline="central">{i + 1}</text>
    {/each}
    {#each Array(60) as _, i}{#if i % 5}<path d="M0 -91V-88" stroke="#94a3b8" transform="rotate({i * 6})" />{/if}{/each}
    <path d="M0 8V-44" stroke="#b8211a" stroke-width="9" stroke-linecap="round" transform="rotate({minutes / 2})" />
    <path d="M0 10V-66" stroke="#141414" stroke-width="5" stroke-linecap="round" transform="rotate({minute * 6})" />
    <circle r="6" fill="#141414" />
  </svg>
  <div class="hands">
    {#each steps as [label, kind, by]}
      <div>
        <span class={kind}>{t(label)}</span>
        <button onclick={() => turn(-by)} disabled={locked} aria-label="{t(label)}: {t('back')}">↺</button>
        <button onclick={() => turn(by)} disabled={locked} aria-label="{t(label)}: {t('forward')}">↻</button>
      </div>
    {/each}
  </div>
</div>

<style>
  .wrap { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 18px 28px; }
  svg { width: clamp(180px, 56vw, 240px); height: auto; }
  text { font: 700 17px var(--display); fill: #141414; }
  .hands { display: grid; gap: 10px; }
  .hands div { display: flex; align-items: center; gap: 8px; }
  .hands span { width: 142px; padding-left: 12px; border-left: 7px solid #fff; }
  .hands .hour { border-color: #e0574f; }
  button { width: 52px; height: 48px; border-radius: 14px; border: 2px solid rgb(255 255 255 / 0.55); background: none; color: #fff; font-size: 1.4rem; cursor: pointer; }
  button:disabled { opacity: 0.35; }
</style>
