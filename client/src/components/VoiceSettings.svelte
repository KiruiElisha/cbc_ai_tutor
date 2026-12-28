<script>
  // How Mwalimu reads aloud. Shown from the Mwalimu screen's speaker button and in More.
  import { onDestroy } from 'svelte'
  import { prefs, setPref } from '../lib/prefs.js'
  import { speak, stopSpeaking } from '../lib/voice.js'
  import { t } from '../lib/i18n.js'
  import Icon from './Icon.svelte'

  let speed = $state(prefs().voiceSpeed)
  let trying = $state(false)

  async function sample() {
    if (trying) {
      stopSpeaking()
      trying = false
      return
    }
    trying = true
    const swahili = prefs().lang === 'sw'
    await speak(
      swahili
        ? 'Hujambo! Mimi ni Mwalimu. Tukate chapati vipande vinne sawa. Kila kipande ni robo.'
        : "Hello! I'm Mwalimu. Let us cut a chapati into four equal pieces. Each piece is one quarter.",
      { lang: swahili ? 'sw-KE' : 'en-KE' },
    )
    trying = false
  }

  function pick(v) {
    setPref('voiceSpeed', v)
    speed = v
    stopSpeaking()
    trying = false
  }
  onDestroy(() => trying && stopSpeaking())
</script>

<div class="row between wrap">
  <b>{t('Reading speed')}</b>
  <div class="row wrap" style="gap: 6px" role="group" aria-label={t('Reading speed')}>
    {#each [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']] as [v, label]}
      <button class="tab" class:on={speed === v} aria-pressed={speed === v} onclick={() => pick(v)}>{t(label)}</button>
    {/each}
    <button class="btn sm soft" onclick={sample}><Icon name={trying ? 'stop' : 'sound'} size={18} />{t(trying ? 'Stop' : 'Try it')}</button>
  </div>
</div>
