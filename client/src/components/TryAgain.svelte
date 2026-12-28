<script>
  // A question like the one just missed. Never marked: it is only to feel it click.
  import { shuffle } from '../lib/quiz.js'
  import { t } from '../lib/i18n.js'
  import Question from './Question.svelte'
  import Verdict from './Verdict.svelte'

  let { q } = $props()
  let chosen = $state(null)
  const options = $derived(shuffle(q.options, q.name + q.question))
  const cls = (o) => (!chosen ? '' : o.is_correct ? 'right' : o === chosen ? 'wrong' : '')
</script>

<div class="again">
  <div class="small muted">{t('One like it, just for practice')}</div>
  <Question question={q.question.replace(/&/g, '&amp;').replace(/</g, '&lt;')} {options} {cls} locked={!!chosen} onpick={(o) => (chosen = o)} />
  {#if chosen}<Verdict ok={!!chosen.is_correct} why={q.why} />{/if}
</div>

<style>
  .again { margin-top: 14px; padding-top: 14px; border-top: 2px dashed var(--line); }
</style>
