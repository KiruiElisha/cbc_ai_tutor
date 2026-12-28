<script>
  /**
   * A new badge, celebrated on the whole screen: Mwalimu, the badge, and kikoi threads falling once.
   * The learner can show it to their parent, who sees it on the family screen after the next sync.
   */
  import { app, celebrations, queue } from '../lib/app.svelte.js'
  import { prefs } from '../lib/prefs.js'
  import { t, tf } from '../lib/i18n.js'
  import { canSpeak, speak, stopSpeaking } from '../lib/voice.js'
  import { readsQuestions } from '../lib/young.js'
  import Mwalimu from './Mwalimu.svelte'

  const badge = $derived(celebrations[0])
  let shown = $state(false)
  let button = $state()

  const threads = Array.from({ length: 22 }, (_, i) => ({ x: (i * 37) % 100, wait: (i % 7) * 0.09, turn: (i * 53) % 360, color: ['#b8211a', '#0b7a3d', '#f59e0b', '#ffffff'][i % 4] }))

  $effect(() => {
    if (!badge) return
    shown = false
    button?.focus()
    if (canSpeak && readsQuestions()) {
      speak(tf('You earned a new badge: {name}!', { name: t(badge.name) }), { lang: prefs().lang === 'sw' ? 'sw-KE' : 'en-KE' })
    }
  })

  async function show() {
    shown = true
    await queue('badge_shared', { badge: badge.id })
  }
  function close() {
    stopSpeaking()
    celebrations.shift()
  }
</script>

<svelte:window onkeydown={(e) => badge && e.key === 'Escape' && close()} />

{#if badge && app.session?.role === 'Learner'}
  {#key badge.id}
    <div class="party" role="dialog" aria-modal="true" aria-label={t('New badge')}>
      <div class="threads" aria-hidden="true">
        {#each threads as p}<i style="left: {p.x}%; background: {p.color}; animation-delay: {p.wait}s; --turn: {p.turn}deg"></i>{/each}
      </div>
      <div class="badge-big">{badge.icon}</div>
      <h2>{t(badge.name)}</h2>
      <p>{t(badge.how)}</p>
      <Mwalimu size={84} mood="happy" />
      <div class="actions">
        <button class="btn sun" bind:this={button} onclick={close}>{t('Keep going')}</button>
        <button class="plain" onclick={show} disabled={shown}>{t(shown ? 'Your parent will see it' : 'Show my parent')}</button>
      </div>
    </div>
  {/key}
{/if}

<style>
  .party {
    position: fixed; inset: 0; z-index: 60; background: var(--board); color: #fff; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 12px; text-align: center; padding: 24px; overflow: hidden;
  }
  .badge-big { font-size: 5.5rem; line-height: 1.1; animation: arrive 0.45s cubic-bezier(0.2, 1.5, 0.5, 1); }
  h2 { font: 700 2.1rem/1.2 var(--display); margin: 0; color: #fff; }
  p { margin: 0 0 8px; font-size: 1.1rem; }
  .actions { display: grid; gap: 10px; width: min(320px, 100%); margin-top: 14px; }
  .plain { min-height: 48px; border-radius: 14px; border: 2px solid rgb(255 255 255 / 0.55); background: none; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
  .plain:disabled { border-color: transparent; cursor: default; }
  .threads i { position: absolute; top: -40px; width: 7px; height: 30px; border-radius: 4px; opacity: 0; animation: fall 1.9s ease-in forwards; }
  @keyframes fall { 0% { opacity: 1; transform: rotate(var(--turn)); } 100% { opacity: 0.9; transform: translateY(112vh) rotate(calc(var(--turn) + 260deg)); } }
  @keyframes arrive { from { transform: scale(0.2); } }
</style>
