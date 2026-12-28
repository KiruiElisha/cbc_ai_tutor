<script>
  /**
   * Mwalimu's help on top of the screen the learner is on, so a question half answered stays where it
   * was. Give it the `message` and `style` to ask with; the same message is only asked once.
   */
  import { onDestroy } from 'svelte'
  import { app } from '../lib/app.svelte.js'
  import { askMwalimu } from '../lib/ask.js'
  import { tutorHtml } from '../lib/format.js'
  import { t } from '../lib/i18n.js'
  import { api, errorText, isOffline } from '../lib/tauri.js'
  import { canSpeak, looksSwahili, speak, stopSpeaking } from '../lib/voice.js'
  import { readsQuestions } from '../lib/young.js'
  import Icon from './Icon.svelte'
  import Modal from './Modal.svelte'
  import Mwalimu from './Mwalimu.svelte'

  let { open = $bindable(false), message = '', style = 'hint', lesson = null, title = 'A hint from Mwalimu' } = $props()

  let answers = $state({})
  let draft = $state('')
  let busy = $state(false)
  let failed = $state(null)
  let speaking = $state(false)
  const answer = $derived(answers[message])

  async function ask() {
    const asked = message
    busy = true
    failed = null
    draft = ''
    try {
      const res = await askMwalimu({ message: asked, style, lesson: lesson?.name || null }, (text) => asked === message && (draft = text))
      answers[asked] = { text: res.answer, interaction: res.interaction }
      if (open && asked === message && canSpeak && readsQuestions()) say()
    } catch (e) {
      if (asked === message) failed = e
    } finally {
      busy = false
    }
  }

  async function say() {
    if (speaking) return hush()
    speaking = true
    const a = answer
    await speak(a.text, {
      lang: looksSwahili(a.text) ? 'sw-KE' : 'en-KE',
      natural: a.interaction && app.online ? (part) => api('tutor.speech', { interaction: a.interaction, part }) : null,
    })
    speaking = false
  }
  function hush() {
    if (speaking) stopSpeaking()
    speaking = false
  }

  $effect(() => {
    if (!open) hush()
    else if (message && !answer && !busy && !failed && app.online) ask()
  })
  $effect(() => {
    message
    failed = null
  })
  onDestroy(hush)
</script>

<Modal bind:open title={t(title)}>
  <div class="help" aria-live="polite">
    <Mwalimu size={52} mood={speaking ? 'talk' : busy ? 'think' : 'calm'} />
    <div class="grow">
      {#if answer}
        <div class="prose">{@html tutorHtml(answer.text)}</div>
      {:else if !app.online || isOffline(failed)}
        <p>{t('I need the internet to help with this one. Here is what the lesson says:')}</p>
        {#if lesson?.summary}<p><b>{lesson.summary}</b></p>{/if}
        {#if lesson?.key_vocabulary}<p>📌 {lesson.key_vocabulary}</p>{/if}
      {:else if failed}
        <p>{errorText(failed)}</p>
        <button class="btn sm" onclick={ask}>{t('Try again')}</button>
      {:else if draft}
        <div class="prose">{@html tutorHtml(draft)}</div>
      {:else}
        <p class="muted">{t('Mwalimu is thinking')}…</p>
      {/if}
    </div>
  </div>
  <div class="row wrap" style="margin-top: 14px">
    <button class="btn grow" onclick={() => (open = false)}>{t('Back to my question')}</button>
    {#if answer && canSpeak}
      <button class="btn ghost" onclick={say}><Icon name={speaking ? 'stop' : 'sound'} size={18} />{t(speaking ? 'Stop reading' : 'Listen')}</button>
    {/if}
  </div>
</Modal>

<style>
  .help { display: flex; gap: 12px; align-items: flex-start; }
  .help .grow { min-width: 0; }
  p { margin: 4px 0 10px; }
</style>
