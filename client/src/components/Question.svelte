<script>
  /**
   * One question and its answers, the same on every screen, with a button that reads it aloud and
   * lights up each answer as it is said. For the youngest it starts by itself and each answer has its
   * own button too. `cls(option)` gives an answer its look: 'on', 'right', 'wrong' or ''.
   */
  import { onDestroy, onMount } from 'svelte'
  import { plain, safeHtml } from '../lib/format.js'
  import { t } from '../lib/i18n.js'
  import { canSpeak, looksSwahili, speakList, stopSpeaking } from '../lib/voice.js'
  import { isYoung, readsQuestions } from '../lib/young.js'
  import Icon from './Icon.svelte'

  let { question, options, onpick, cls = () => '', locked = false, auto = true } = $props()

  let saying = $state(null) // null, or the index being read: 0 the question, 1 the first answer…
  const young = isYoung()
  const letter = (i) => String.fromCharCode(65 + i)
  const words = $derived(plain(question))
  const lang = $derived(looksSwahili([words, ...options.map((o) => o.text)].join(' ')) ? 'sw-KE' : 'en-KE')

  async function read(items, first = 0) {
    saying = first
    await speakList(items, { lang, onItem: (i) => (saying = i < 0 ? null : first + i) })
  }
  function hush() {
    if (saying === null) return
    stopSpeaking()
    saying = null
  }
  const all = () => (saying === null ? read([words, ...options.map((o, i) => `${letter(i)}: ${o.text}.`)]) : hush())

  onMount(() => {
    if (auto && canSpeak && !locked && readsQuestions()) all()
  })
  onDestroy(hush)
</script>

<div class="ask">
  <div class="prose ask-text" class:said={saying === 0}>{@html safeHtml(question)}</div>
  {#if canSpeak}
    <button class="hear" onclick={all} aria-label={t(saying === null ? 'Read the question to me' : 'Stop reading')}><Icon name={saying === null ? 'sound' : 'stop'} /></button>
  {/if}
</div>
{#each options as o, i (o.id)}
  <div class="answer">
    <button class="option {cls(o)}" class:said={saying === i + 1} onclick={() => { hush(); onpick(o) }} disabled={locked}>
      <span class="mark">{letter(i)}</span>
      <span class="grow">{o.text}</span>
      {#if cls(o) === 'right'}<span aria-label={t('Right answer')}>✓</span>{/if}
    </button>
    {#if young && canSpeak}
      <button class="hear small-hear" onclick={() => { hush(); read([o.text], i + 1) }} aria-label="{t('Listen')}: {o.text}"><Icon name="sound" size={20} /></button>
    {/if}
  </div>
{/each}

<style>
  .ask { display: flex; gap: 10px; align-items: flex-start; margin: 6px 0 12px; }
  .ask-text { flex: 1; min-width: 0; font-weight: 600; border-radius: 8px; padding: 8px 0; }
  .ask-text.said { background: var(--sun-soft); box-shadow: 0 0 0 6px var(--sun-soft); }
  .answer { display: flex; gap: 8px; align-items: stretch; margin-bottom: 8px; }
  .answer .option { margin: 0; flex: 1; min-width: 0; align-items: center; }
  .option.said { box-shadow: 0 0 0 3px var(--sun); }
  .hear {
    width: 48px; min-height: 48px; border-radius: 14px; border: 0; background: var(--brand-soft); color: var(--brand-dark);
    display: grid; place-items: center; cursor: pointer; flex-shrink: 0;
  }
  .small-hear { background: none; border: 2px solid var(--line); }
</style>
