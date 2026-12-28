<script>
  // Right or not, and the reason in a sentence. Read out for learners whose questions are.
  import { onDestroy, onMount } from 'svelte'
  import { t } from '../lib/i18n.js'
  import { canSpeak, looksSwahili, speakList, stopSpeaking } from '../lib/voice.js'
  import { readsQuestions } from '../lib/young.js'
  import Mwalimu from './Mwalimu.svelte'

  let { ok, why = '', children } = $props()
  let talking = $state(false)

  onMount(async () => {
    if (!canSpeak || !readsQuestions()) return
    talking = true
    const said = t(ok ? 'Correct!' : 'Not quite.')
    if (why) await speakList([`${said} ${why}`], { lang: looksSwahili(why) ? 'sw-KE' : 'en-KE' })
    else await speakList([said], { lang: said === 'Correct!' || said === 'Not quite.' ? 'en-KE' : 'sw-KE' })
    talking = false
  })
  onDestroy(() => talking && stopSpeaking())
</script>

<div class="verdict" class:ok role="status">
  <Mwalimu size={44} mood={talking ? 'talk' : ok ? 'happy' : 'calm'} />
  <div class="grow">
    <b>{t(ok ? 'Correct!' : 'Not quite: the right answer is marked green.')}</b>
    {#if why}<p>{why}</p>{/if}
    {@render children?.()}
  </div>
</div>

<style>
  .verdict { display: flex; gap: 12px; align-items: flex-start; margin-top: 12px; padding: 12px; border-radius: 14px; background: var(--sun-soft); color: var(--ink); animation: pop 0.25s; }
  .verdict.ok { background: var(--ok-soft); }
  b { display: block; padding-top: 2px; }
  p { margin: 4px 0 0; line-height: 1.5; }
  @keyframes pop { 50% { transform: scale(1.02); } }
</style>
