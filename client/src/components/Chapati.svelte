<script>
  /**
   * The welcome board: a lesson anyone can try before signing in. A chapati in four pieces; tap one
   * to eat it, and the fraction on the board and Mwalimu's words follow. No server needed.
   */
  import { onDestroy } from 'svelte'
  import { t } from '../lib/i18n.js'
  import { canSpeak, speak, stopSpeaking } from '../lib/voice.js'
  import { prefs } from '../lib/prefs.js'
  import Mwalimu from './Mwalimu.svelte'
  import Icon from './Icon.svelte'

  let eaten = $state([false, false, false, false])
  let talking = $state(false)
  let n = $derived(eaten.filter(Boolean).length)

  const lines = [
    'Tap a piece of the chapati to eat it.',
    'You ate one piece out of four. That is one quarter.',
    'Two quarters. That is the same as half!',
    'Three quarters. Only one quarter is left.',
    'Four quarters make one whole. You ate it all!',
  ]
  // One quarter, pulled a little away from the middle; the others are it turned.
  const spots = [[34, -52, 7], [62, -30, 5], [26, -26, 4], [54, -58, 3.5], [70, -14, 3]]

  function eat(i) {
    eaten[i] = !eaten[i]
    hush()
  }
  function hush() {
    if (talking) stopSpeaking()
    talking = false
  }
  async function hear() {
    if (talking) return hush()
    talking = true
    const said = n
    await speak(t(lines[n]), { lang: prefs().lang === 'sw' ? 'sw-KE' : 'en-KE' })
    if (said === n) talking = false
  }
  onDestroy(hush)
</script>

<div class="lesson">
  <div class="plate">
    <svg viewBox="-104 -104 208 208" role="group" aria-label={t('A chapati cut into four equal pieces')}>
      <circle r="100" class="dish" />
      {#each eaten as gone, i}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <g
          class="piece"
          class:gone
          role="checkbox"
          aria-checked={gone}
          aria-label="{t('Piece')} {i + 1}"
          tabindex="0"
          transform="rotate({i * 90})"
          onclick={() => eat(i)}
          onkeydown={(e) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), eat(i))}
        >
          <path d="M3 -3V-88A85 85 0 0 1 88 -3Z" />
          {#each spots as [x, y, r]}<ellipse cx={x} cy={y} rx={r} ry={r * 0.75} />{/each}
        </g>
      {/each}
    </svg>
    <div class="fraction" aria-hidden="true"><span>{n}</span><span>4</span></div>
  </div>
  <div class="says">
    <Mwalimu size={52} mood={talking ? 'talk' : n === 4 ? 'happy' : 'calm'} />
    <p aria-live="polite">{t(lines[n])}</p>
    {#if canSpeak}
      <button class="hear" onclick={hear} aria-label={t(talking ? 'Stop' : 'Listen')}><Icon name={talking ? 'stop' : 'sound'} /></button>
    {/if}
  </div>
</div>

<style>
  .lesson { display: grid; gap: 16px; }
  .plate { display: flex; align-items: center; justify-content: center; gap: clamp(20px, 7vw, 44px); }
  svg[role='group'] { width: clamp(136px, 40vw, 176px); height: auto; display: block; overflow: visible; }
  .dish { fill: none; stroke: rgb(255 255 255 / 0.35); stroke-width: 2; stroke-dasharray: 5 6; }
  .piece { cursor: pointer; outline: none; }
  .piece path { fill: #efc27a; stroke: #cf9440; stroke-width: 2.5; stroke-linejoin: round; transition: opacity 0.18s; }
  .piece ellipse { fill: #b9742c; opacity: 0.75; transition: opacity 0.18s; }
  .piece.gone path { opacity: 0.1; }
  .piece.gone ellipse { opacity: 0; }
  .piece:focus-visible path { stroke: #fff; stroke-width: 5; }
  .fraction { font: 700 3.6rem/1 var(--display); color: #fff; display: grid; text-align: center; min-width: 1.2em; }
  .fraction span:first-child { border-bottom: 4px solid #fff; padding-bottom: 8px; }
  .fraction span:last-child { padding-top: 10px; }
  .says { display: flex; align-items: center; gap: 12px; }
  .says p { flex: 1; margin: 0; min-height: 3em; display: flex; align-items: center; line-height: 1.45; }
  .hear {
    width: 48px; height: 48px; border-radius: 50%; border: 2px solid rgb(255 255 255 / 0.55); background: none; color: #fff;
    display: grid; place-items: center; cursor: pointer; flex-shrink: 0;
  }
  .hear:hover { background: rgb(255 255 255 / 0.12); }
  @media (min-width: 900px) {
    .lesson { gap: 32px; }
    svg[role='group'] { width: min(24vw, 290px); }
    .fraction { font-size: 6rem; }
    .says p { font-size: 1.15rem; }
  }
  @media (max-height: 560px) and (max-width: 899px) { svg[role='group'] { width: 120px; } }
</style>
