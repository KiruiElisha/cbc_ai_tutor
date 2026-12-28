<script>
  import { onMount } from 'svelte'
  import { app } from '../../lib/app.svelte.js'
  import { shuffle, similarQuestion } from '../../lib/quiz.js'
  import { t, tf } from '../../lib/i18n.js'
  import { due, mark } from '../../lib/review.js'
  import TopBar from '../../components/TopBar.svelte'
  import Loading from '../../components/Loading.svelte'
  import Empty from '../../components/Empty.svelte'
  import AskSheet from '../../components/AskSheet.svelte'
  import Question from '../../components/Question.svelte'
  import TryAgain from '../../components/TryAgain.svelte'
  import Verdict from '../../components/Verdict.svelte'
  import { plain } from '../../lib/format.js'

  let questions = $state(null)
  let step = $state(0)
  let chosen = $state(null)
  let right = $state(0)
  let trying = $state(false)
  let help = $state(false)
  const student = app.session?.profile?.learner?.student

  onMount(async () => {
    const { questions: qs } = await due(student)
    questions = qs.map((q) => ({ ...q, options: shuffle(q.options, q.name + new Date().toDateString()) }))
  })

  let q = $derived(questions?.[step])
  let similar = $derived(q && similarQuestion(q))
  let finished = $derived(questions && step >= questions.length)

  function pick(o) {
    if (chosen) return
    chosen = o
    const ok = !!o.is_correct
    if (ok) right++
    mark(student, q.name, ok)
  }

  function next() {
    chosen = null
    trying = false
    step++
  }

  const cls = (o) => (!chosen ? '' : o.is_correct ? 'right' : o === chosen ? 'wrong' : '')
</script>

<TopBar title={t("Today's practice")} backTo="/" />
<div class="page" style="max-width: 720px">
  {#if !questions}
    <Loading />
  {:else if !questions.length}
    <Empty icon="🌟" title={t('All caught up!')}>
      <p>{t('Questions from your quizzes come back here on the right day to help you remember. Take a quiz to add more.')}</p>
      <a class="btn" href="#/">{t('Back to lessons')}</a>
    </Empty>
  {:else if finished}
    <div class="hero center">
      <div style="font-size: 2.6rem">{right === questions.length ? '🏆' : '💪'}</div>
      <div class="stat">{tf('{a} of {b} correct', { a: right, b: questions.length })}</div>
      <div>{t(right === questions.length ? 'Perfect! These come back later to stay fresh.' : 'The ones you missed come back tomorrow.')}</div>
    </div>
    <a class="btn block" href="#/">{t('Done')}</a>
  {:else}
    <div class="steps-line small muted">{tf('Question {n} of {total}', { n: step + 1, total: questions.length })}</div>
    <div class="bar" style="margin-bottom: 14px"><i style="width: {(100 * step) / questions.length}%"></i></div>
    {#key q.name}
      <div class="card">
        <Question question={q.question} options={q.options} {cls} locked={!!chosen} onpick={pick} />
        {#if chosen}
          <Verdict ok={!!chosen.is_correct} why={q.why}>
            {#if !chosen.is_correct}
              <div class="row wrap" style="gap: 8px; margin-top: 10px">
                {#if similar && !trying}<button class="btn sm" onclick={() => (trying = true)}>{t('Try one like it')}</button>{/if}
                <button class="btn sm ghost" onclick={() => (help = true)}>{t(q.why ? 'Tell me more' : 'Why?')}</button>
              </div>
            {/if}
          </Verdict>
          {#if trying}<TryAgain q={similar} />{/if}
          <button class="btn block" style="margin-top: 12px" onclick={next}>{t(step < questions.length - 1 ? 'Next question' : 'See my score')}</button>
        {/if}
      </div>
    {/key}
  {/if}
</div>
{#if q}<AskSheet bind:open={help} style="steps" title="Why is that the answer?" message={`Help me understand why the answer to this is right: ${plain(q.question)}`} />{/if}
