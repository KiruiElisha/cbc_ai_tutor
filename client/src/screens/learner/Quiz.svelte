<script>
  import { onDestroy, onMount } from 'svelte'
  import { app, celebrations, queue } from '../../lib/app.svelte.js'
  import { call, errorText } from '../../lib/tauri.js'
  import { enc } from '../../lib/router.svelte.js'
  import { level, nowString, plain } from '../../lib/format.js'
  import { markQuiz, praise, shuffle, similarQuestion } from '../../lib/quiz.js'
  import { clearDraft, loadDraft, saveDraft } from '../../lib/draft.js'
  import { fresh } from '../../lib/badges.js'
  import * as L from '../../lib/learner.js'
  import TopBar from '../../components/TopBar.svelte'
  import Loading from '../../components/Loading.svelte'
  import Empty from '../../components/Empty.svelte'
  import AskSheet from '../../components/AskSheet.svelte'
  import Mwalimu from '../../components/Mwalimu.svelte'
  import Question from '../../components/Question.svelte'
  import TryAgain from '../../components/TryAgain.svelte'
  import Verdict from '../../components/Verdict.svelte'
  import { t, tf } from '../../lib/i18n.js'

  let { params } = $props()
  let quiz = $state(null)
  let lesson = $state(null)
  let questions = $state([])
  let answers = $state({})
  let attempts = $state([])
  let result = $state(null)
  let said = $state(null)
  let error = $state('')
  let loading = $state(true)
  let step = $state(0)
  let checked = $state({})
  let trying = $state({})
  let next = $state(null)
  let back = $state(false)
  let help = $state({ open: false, message: '', style: 'hint', title: 'A hint from Mwalimu' })
  const student = app.session?.profile?.learner?.student

  // Answers are kept while the quiz is open, with the time spent, so leaving never loses them.
  let seed = nowString()
  let since = Date.now()
  let spent = 0
  const seconds = () => spent + Math.round((Date.now() - since) / 1000)
  const keep = () => {
    if (quiz && !result && Object.values(answers).some((a) => a.size)) saveDraft(student, quiz.name, { answers, checked, step, seed, spent: seconds() })
  }

  onMount(async () => {
    try {
      quiz = await call('local_quiz', { name: params.id })
      const draft = loadDraft(student, quiz.name, quiz.question_rows)
      if (draft) {
        ;({ answers, checked, step, seed, spent } = draft)
        back = true
      }
      questions = quiz.question_rows.map((q) => ({ ...q, options: shuffle(q.options, q.name + seed) }))
      attempts = (await L.mine('quiz_attempt')).filter((a) => a.quiz === params.id)
      if (params.lesson) lesson = await L.one('lesson', params.lesson)
    } catch (e) {
      error = errorText(e)
    }
    since = Date.now()
    loading = false
  })
  onDestroy(keep)

  let used = $derived(attempts.length)
  let left = $derived(quiz?.max_attempts ? Math.max(quiz.max_attempts - used, 0) : null)
  let answered = $derived(questions.filter((q) => answers[q.name]?.size).length)

  function pick(q, id) {
    if (result || checked[q.name]) return
    const multi = q.question_type === 'Multiple Correct Answer'
    const set = new Set(multi ? answers[q.name] || [] : [])
    if (multi && set.has(id)) set.delete(id)
    else set.add(id)
    answers[q.name] = set
    keep()
  }
  function check(q) {
    checked[q.name] = true
    keep()
  }
  function goTo(i) {
    step = i
    keep()
    window.scrollTo(0, 0)
  }

  /** Whether the learner's choice for one question is exactly the right options. */
  function isRight(q) {
    const want = q.options.filter((o) => o.is_correct).map((o) => o.id).sort().join()
    return [...(answers[q.name] || [])].sort().join() === want
  }

  const asked = (q) => `${plain(q.question)} (${q.options.map((o) => o.text).join(' / ')})`
  function hint(q) {
    help = { open: true, style: 'hint', title: 'A hint from Mwalimu', message: `I'm stuck on this question: ${asked(q)}` }
  }
  function why(q) {
    const right = q.options.filter((o) => o.is_correct).map((o) => o.text).join(', ')
    help = { open: true, style: 'steps', title: 'Why is that the answer?', message: `Help me understand why the answer is "${right}": ${asked(q)}` }
  }

  async function suggestNext(score) {
    if (!lesson) return
    if (score < (quiz.passing_score || 50)) {
      next = { lesson, why: 'Read it once more, then try again: it sticks the second time.' }
      return
    }
    const done = await L.progressByLesson()
    const lessons = await L.list('lesson', lesson.course)
    const after = lessons.slice(lessons.findIndex((l) => l.name === lesson.name) + 1)
    const found = after.find((l) => !l.locked && done[l.name]?.status !== 'Completed')
    if (found) next = { lesson: found, why: 'The next lesson in this learning area.' }
  }

  async function submit() {
    result = markQuiz(questions, answers)
    const scores = attempts.filter((a) => a.score != null).map((a) => Number(a.score)).filter((s) => !isNaN(s))
    said = praise(result.score, scores.length ? Math.max(...scores) : null, quiz.passing_score || 50)
    clearDraft(student, quiz.name)
    back = false
    window.scrollTo(0, 0)
    suggestNext(result.score)
    await queue('quiz_attempt', {
      quiz: quiz.name,
      lesson: params.lesson || null,
      answers: questions.map((q) => ({ question: q.name, selected: [...(answers[q.name] || [])] })),
      started_at: nowString(new Date(Date.now() - seconds() * 1000)),
      completed_at: nowString(),
      score: result.score,
    })
    celebrations.push(...(await fresh(student)))
  }

  function restart() {
    clearDraft(student, quiz.name)
    seed = nowString()
    since = Date.now()
    spent = 0
    questions = quiz.question_rows.map((q) => ({ ...q, options: shuffle(q.options, q.name + seed) }))
    answers = {}
    checked = {}
    trying = {}
    next = null
    result = null
    back = false
    step = 0
    window.scrollTo(0, 0)
  }
  function retry() {
    attempts = [...attempts, { score: result.score }]
    restart()
  }

  const optionClass = (q, o) => {
    const chosen = answers[q.name]?.has(o.id)
    if (!result && !checked[q.name]) return chosen ? 'on' : ''
    if (o.is_correct) return 'right'
    return chosen ? 'wrong' : ''
  }
</script>

{#snippet afterwards(q)}
  {@const ok = isRight(q)}
  {@const similar = ok ? null : similarQuestion(q)}
  <Verdict {ok} why={q.why}>
    {#if !ok}
      <div class="row wrap" style="gap: 8px; margin-top: 10px">
        {#if similar && !trying[q.name]}<button class="btn sm" onclick={() => (trying[q.name] = true)}>{t('Try one like it')}</button>{/if}
        <button class="btn sm ghost" onclick={() => why(q)}>{t(q.why ? 'Tell me more' : 'Why?')}</button>
      </div>
    {/if}
  </Verdict>
  {#if similar && trying[q.name]}<TryAgain q={similar} />{/if}
{/snippet}

<TopBar title={quiz?.title || t('Quiz')} backTo={params.lesson ? '/lesson/' + enc(params.lesson) : '/'} />
<div class="page">
  {#if loading}
    <Loading />
  {:else if error}
    <Empty icon="📶" title={t('Quiz not available')}><p>{error}</p></Empty>
  {:else if left === 0 && !result}
    <Empty icon="🏁" title={t('No attempts left')}>
      <p>{tf('You have used all {n} attempts on this quiz. Your best score is saved.', { n: quiz.max_attempts })}</p>
    </Empty>
  {:else}
    {#if result}
      <div class="hero score">
        <Mwalimu size={84} mood={said[0]} />
        <div>
          <div class="stat">{tf('{a} of {b} correct', { a: result.correct, b: result.total })}</div>
          <p>{tf(said[1], said[2])}</p>
          <div class="small muted">{Math.round(result.score)}% · {t(level(result.score))}</div>
        </div>
      </div>
      <div class="row wrap" style="margin-bottom: 16px">
        {#if left === null || left > 1}<button class="btn ghost" onclick={retry}>{t('Try again')}</button>{/if}
        {#if params.lesson}<a class="btn ghost" href={`#/tutor?lesson=${enc(params.lesson)}`}>💬 {t('Ask Mwalimu')}</a>{/if}
        <a class="btn" href="#/">{t('Back to lessons')}</a>
      </div>
      {#if next}
        <a class="card tap row learn-next" href={`#/lesson/${enc(next.lesson.name)}`}>
          <span class="today-ico">{next.lesson.name === params.lesson ? '🔁' : '➡️'}</span>
          <span class="grow"><small class="muted">{t(next.lesson.name === params.lesson ? 'Learn this again' : 'Learn this next')}</small><b style="display: block">{next.lesson.title}</b><small class="muted">{t(next.why)}</small></span>
        </a>
      {/if}
      <p class="small muted">{t('Your teacher sees the score after your next sync.')}</p>
    {:else}
      {#if back}
        <div class="banner info"><span class="grow">{t('Welcome back. Your answers are still here.')}</span><button class="link" onclick={restart}>{t('Start again')}</button></div>
      {/if}
      <div class="dots" aria-label={tf('Question {n} of {total}', { n: step + 1, total: questions.length })}>
        {#each questions as q, i}<button class:done={answers[q.name]?.size} class:now={i === step} onclick={() => goTo(i)} aria-label={tf('Question {n}', { n: i + 1 })}></button>{/each}
      </div>
      <div class="row between small muted" style="margin-bottom: 10px">
        <span>{tf('{a} of {b} answered', { a: answered, b: questions.length })}</span>
        {#if left !== null}<span>{tf('Attempts left: {n}', { n: left })}</span>{/if}
      </div>
    {/if}

    {#each result ? questions : questions.slice(step, step + 1) as q, k (q.name)}
      <div class="card">
        <div class="small muted">{tf('Question {n}', { n: (result ? k : step) + 1 })}{q.question_type === 'Multiple Correct Answer' ? ' · ' + t('pick all that are right') : ''}</div>
        <Question question={q.question} options={q.options} auto={!result} cls={(o) => optionClass(q, o)} locked={!!result || !!checked[q.name]} onpick={(o) => pick(q, o.id)} />
        {#if !result && !checked[q.name]}
          <!-- A hint for this question, not its answer: the quiz still checks what the learner knows. -->
          <button class="hint" onclick={() => hint(q)}><Mwalimu size={34} />{t('Stuck? Get a hint')}</button>
        {:else if !result}{@render afterwards(q)}
        {:else if result && !isRight(q)}
          {@const similar = similarQuestion(q)}
          <p class="reason">{q.why || ''} <button class="link" onclick={() => why(q)}>{t(q.why ? 'Tell me more' : 'Why?')}</button>{#if similar && !trying[q.name]} <button class="link" onclick={() => (trying[q.name] = true)}>{t('Try one like it')}</button>{/if}</p>
          {#if similar && trying[q.name]}<TryAgain q={similar} />{/if}
        {:else if q.why && result}<p class="reason">{q.why}</p>{/if}
      </div>
    {/each}

    {#if !result && questions.length}
      <div class="row" style="margin-top: 16px">
        {#if step > 0}<button class="btn ghost" onclick={() => goTo(step - 1)}>{t('Back')}</button>{/if}
        {#if !checked[questions[step].name]}
          <button class="btn grow" onclick={() => check(questions[step])} disabled={!answers[questions[step].name]?.size}>{t('Check my answer')}</button>
        {:else if step < questions.length - 1}
          <button class="btn grow" onclick={() => goTo(step + 1)}>{t('Next question')}</button>
        {:else}
          <button class="btn grow" onclick={submit} disabled={answered < questions.length}>
            {answered < questions.length ? tf('Answer all {n} questions', { n: questions.length }) : t('See my score')}
          </button>
        {/if}
      </div>
    {/if}
  {/if}
</div>

<AskSheet bind:open={help.open} message={help.message} style={help.style} title={help.title} {lesson} />

<style>
  .dots { display: flex; gap: 6px; margin-bottom: 10px; }
  .dots button { flex: 1; height: 24px; border: 0; padding: 0; background: none; cursor: pointer; }
  .dots button::before { content: ''; display: block; height: 8px; border-radius: 99px; background: var(--line); }
  .dots button.done::before { background: var(--brand); }
  .dots button.now::before { background: var(--sun); }
  .hint { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 4px 8px 4px 0; border: 0; background: none; color: var(--brand-dark); font: inherit; font-weight: 700; cursor: pointer; }
  .score { display: flex; align-items: center; gap: 16px; }
  .score .stat { color: #fff; }
  .score p { margin: 4px 0 6px; font-size: 1.08rem; }
  .reason { margin: 10px 0 0; line-height: 1.5; }
  .learn-next { gap: 12px; margin-bottom: 14px; border-left: 4px solid var(--brand); }
</style>
