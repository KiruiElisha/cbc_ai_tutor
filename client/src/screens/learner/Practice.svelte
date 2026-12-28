<script>
  import { onMount } from 'svelte'
  import { app, queue } from '../../lib/app.svelte.js'
  import { api } from '../../lib/tauri.js'
  import { enc } from '../../lib/router.svelte.js'
  import { t, tf } from '../../lib/i18n.js'
  import * as L from '../../lib/learner.js'
  import TopBar from '../../components/TopBar.svelte'
  import Loading from '../../components/Loading.svelte'
  import Question from '../../components/Question.svelte'
  import ErrorBox from '../../components/ErrorBox.svelte'

  let { params } = $props()
  let lesson = $state(null)
  let set = $state(null)
  let picked = $state([])
  let checked = $state(false)
  let busy = $state(false)
  let error = $state(null)

  onMount(async () => {
    if (params.lesson) lesson = await L.one('lesson', params.lesson)
  })

  async function make() {
    busy = true
    error = null
    try {
      set = await api('tutor.practice', { lesson: lesson?.name, count: 5 })
      picked = set.questions.map(() => -1)
      checked = false
    } catch (e) {
      error = e
    } finally {
      busy = false
    }
  }

  async function check() {
    checked = true
    await queue('practice_answers', { practice: set.practice, answers: picked })
    window.scrollTo(0, 0)
  }

  // These come as plain text; the question component shows HTML.
  const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;')

  let score = $derived(set ? set.questions.filter((q, i) => q.answer === picked[i]).length : 0)
</script>

<TopBar title={t('Practice')} backTo={lesson ? '/lesson/' + enc(lesson.name) : '/'} />
<div class="page">
  {#if !set}
    <div class="card center">
      <div style="font-size: 2.4rem">🎯</div>
      <h2>{t('Practice questions')}</h2>
      <p class="muted">{lesson ? tf('Mwalimu writes fresh questions on {title}, then explains each answer.', { title: lesson.title }) : t('Mwalimu writes fresh questions, then explains each answer.')}</p>
      {#if !app.online}<div class="banner info">📶 {t('Making new questions needs the internet.')}</div>{/if}
      <ErrorBox {error} />
      <button class="btn" onclick={make} disabled={busy || !app.online || !lesson}>{t(busy ? 'Writing questions…' : 'Make 5 questions')}</button>
      {#if !lesson}<p class="small muted" style="margin-top: 10px">{t('Open a lesson and tap Practice to choose the topic.')}</p>{/if}
    </div>
    {#if busy}<Loading />{/if}
  {:else}
    {#if checked}
      <div class="hero center">
        <div class="stat">{tf('{a} of {b} correct', { a: score, b: set.questions.length })}</div>
        <div>{t(score === set.questions.length ? 'Every answer right. Hongera!' : 'Read the reasons below 👇')}</div>
      </div>
    {/if}
    <h2>{set.title}</h2>
    {#each set.questions as q, i}
      <div class="card">
        <div class="small muted">{tf('Question {n}', { n: i + 1 })}</div>
        <Question
          question={escape(q.question)}
          options={q.options.map((text, id) => ({ id, text }))}
          auto={false}
          cls={(o) => (checked ? (o.id === q.answer ? 'right' : picked[i] === o.id ? 'wrong' : '') : picked[i] === o.id ? 'on' : '')}
          locked={checked}
          onpick={(o) => (picked[i] = o.id)}
        />
        {#if checked && q.explanation}<div class="banner info small">💡 {q.explanation}</div>{/if}
      </div>
    {/each}
    {#if !checked}
      <button class="btn block" style="margin-top: 14px" onclick={check} disabled={picked.includes(-1)}>{t('Check my answers')}</button>
    {:else}
      <div class="row wrap" style="margin-top: 14px">
        <button class="btn" onclick={make} disabled={busy || !app.online}>{t(busy ? 'Writing questions…' : 'New questions')}</button>
        <a class="btn ghost" href={lesson ? '#/lesson/' + enc(lesson.name) : '#/'}>{t('Back to the lesson')}</a>
      </div>
    {/if}
  {/if}
</div>
