<script>
  import { onMount } from 'svelte'
  import { date, level, minutes, plain } from '../../lib/format.js'
  import * as L from '../../lib/learner.js'
  import TopBar from '../../components/TopBar.svelte'
  import Loading from '../../components/Loading.svelte'
  import { subject } from '../../lib/subjects.js'
  import { earned } from '../../lib/badges.js'
  import { t, tf } from '../../lib/i18n.js'

  let areas = $state([])
  let competencies = $state([])
  let totals = $state({ lessons: 0, done: 0, time: 0, quizzes: 0 })
  let loading = $state(true)
  let act = $state({ streak: 0 })
  let badges = $state([])

  onMount(async () => {
    act = await L.activity()
    badges = await earned()
    const done = await L.progressByLesson()
    const best = await L.bestScores()
    const attempts = await L.mine('quiz_attempt')
    const out = []
    let sum = { lessons: 0, done: 0, time: 0, quizzes: attempts.length }
    for (const a of await L.list('area')) {
      const lessons = await L.list('lesson', a.name)
      const finished = lessons.filter((l) => done[l.name]?.status === 'Completed').length
      const scores = lessons.filter((l) => l.quiz && best[l.quiz] != null).map((l) => best[l.quiz])
      const time = lessons.reduce((s, l) => s + Number(done[l.name]?.time_spent || 0), 0)
      sum.lessons += lessons.length
      sum.done += finished
      sum.time += time
      out.push({ ...a, total: lessons.length, finished, avg: scores.length ? scores.reduce((x, y) => x + y, 0) / scores.length : null, time })
    }
    areas = out
    totals = sum
    competencies = []
    for (const c of await L.mine('competency')) {
      const o = c.learning_outcome ? await L.one('outcome', c.learning_outcome) : null
      competencies.push({ ...c, outcome: o ? plain(o.description) : c.learning_outcome })
    }
    loading = false
  })

  const tone = (s) => ({ Advanced: 'ok', Proficient: 'brand', Emerging: 'warn' })[s] || ''
</script>

<TopBar title={t('My progress')} />
<div class="page">
  {#if loading}
    <Loading />
  {:else}
    <div class="grid small">
      <div class="card"><div class="stat">{totals.done}</div><div class="small muted">{tf('lessons done of {n}', { n: totals.lessons })}</div></div>
      <div class="card"><div class="stat">{totals.quizzes}</div><div class="small muted">{t('quizzes taken')}</div></div>
      <div class="card"><div class="stat">{minutes(totals.time)}</div><div class="small muted">{t('spent learning')}</div></div>
      <div class="card"><div class="stat">🔥 {act.streak}</div><div class="small muted">{t(act.streak === 1 ? 'day in a row' : 'days in a row')}</div></div>
    </div>

    <div class="section"><h2>{t('Badges')}</h2><span class="small muted">{badges.filter((b) => b.got).length} {t('of')} {badges.length}</span></div>
    <div class="badges">
      {#each badges as b}
        <div class="badge" class:got={b.got} title={t(b.how)}>
          <span class="badge-icon">{b.got ? b.icon : '🔒'}</span>
          <b>{t(b.name)}</b>
          <small>{t(b.how)}</small>
        </div>
      {/each}
    </div>

    <div class="section"><h2>{t('By learning area')}</h2></div>
    {#each areas.filter((a) => a.total) as a}
      {@const look = subject(a.title)}
      <div class="card" style={look.style}>
        <div class="row between"><span class="row"><span class="chip" style="width: 34px; height: 34px; font-size: 1.05rem; margin: 0">{look.icon}</span><b>{a.title}</b></span><span class="small muted">{a.finished}/{a.total}</span></div>
        <div class="bar" style="margin: 10px 0 8px"><i style="width: {(100 * a.finished) / a.total}%; background: var(--c)"></i></div>
        <div class="small muted">
          {#if a.avg != null}{t('Quiz average')} {Math.round(a.avg)}% · {t(level(a.avg))}{:else}{t('No quizzes yet')}{/if}
        </div>
      </div>
    {:else}
      <p class="muted">{t('Finish a lesson to see your progress here.')}</p>
    {/each}

    {#if competencies.length}
      <div class="section"><h2>{t('From your teachers')}</h2></div>
      {#each competencies as c}
        <div class="card flat">
          <div class="row between"><span class="pill {tone(c.status)}">{c.status}</span><span class="small muted">{date(c.date)}</span></div>
          <p style="margin: 8px 0 4px">{c.outcome}</p>
          {#if c.comments}<div class="small muted">“{c.comments}”</div>{/if}
        </div>
      {/each}
    {/if}
  {/if}
</div>
