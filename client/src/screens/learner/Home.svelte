<script>
  import { onMount } from 'svelte'
  import { app, celebrations, syncNow, refreshState } from '../../lib/app.svelte.js'
  import { call, errorText } from '../../lib/tauri.js'
  import { go, enc } from '../../lib/router.svelte.js'
  import { ago, date } from '../../lib/format.js'
  import * as L from '../../lib/learner.js'
  import Loading from '../../components/Loading.svelte'
  import Empty from '../../components/Empty.svelte'
  import ParentGate from '../../components/ParentGate.svelte'
  import { hasPin } from '../../lib/parentPin.js'
  import { prefs } from '../../lib/prefs.js'
  import { subject } from '../../lib/subjects.js'
  import * as Review from '../../lib/review.js'
  import { fresh } from '../../lib/badges.js'
  import { examName } from '../../lib/exam.js'
  import { t, tf } from '../../lib/i18n.js'
  import { todaysLesson } from '../../lib/today.js'
  import { isYoung } from '../../lib/young.js'
  import YoungHome from '../../components/YoungHome.svelte'

  let st = $state(null)
  let areas = $state([])
  let counts = $state({})
  let resume = $state(null)
  let due = $state(0)
  let loading = $state(true)
  let firstSync = $state(false)
  let act = $state({ streak: 0, today: 0, goal: 3 })
  let today = $state(null)
  const young = isYoung()
  let practice = $state({ questions: [], total: 0 })

  const first = () => (app.session?.profile?.learner?.first_name || app.session?.profile?.learner?.name || '').split(' ')[0]

  async function load() {
    st = await L.status()
    act = await L.activity()
    areas = await L.list('area')
    const done = await L.progressByLesson()
    const c = {}
    const byArea = []
    let latest = null
    for (const a of areas) {
      const lessons = await L.list('lesson', a.name)
      byArea.push({ area: a, lessons })
      const finished = lessons.filter((l) => done[l.name]?.status === 'Completed').length
      c[a.name] = { total: lessons.length, done: finished }
      for (const l of lessons) {
        const p = done[l.name]
        if (p && p.status !== 'Completed' && (!latest || String(p.last_opened) > String(latest.p.last_opened))) latest = { l, p }
      }
    }
    counts = c
    today = todaysLesson(byArea, done)
    resume = latest
    const subs = Object.fromEntries((await L.mine('submission')).map((s) => [s.assignment, s]))
    due = (await L.mine('assignment')).filter((a) => a.status === 'Published' && !subs[a.name]).length
    practice = await Review.due(app.session?.profile?.learner?.student)
    celebrations.push(...(await fresh(app.session?.profile?.learner?.student)))
    loading = false
  }

  onMount(() => {
    load().then(async () => {
      if (!st.has_content) {
        firstSync = true
        await syncNow()
        firstSync = false
        await load()
      }
    })
    const onSynced = () => load()
    window.addEventListener('cbc:synced', onSynced)
    return () => window.removeEventListener('cbc:synced', onSynced)
  })

  let gate = $state(false)

  function backToParent() {
    if (hasPin()) gate = true
    else leave()
  }

  async function leave() {
    try {
      await call('back_to_parent')
      await refreshState()
      go('/', { replace: true })
    } catch (e) {
      alert(errorText(e))
    }
  }

</script>

{#snippet notices()}
  {#if st?.entitlement && !st.entitlement.active}
    <div class="banner" style="margin: 14px 0 0">🔒 {t('Your family plan has ended. Free lessons still work. Ask a parent to renew.')}</div>
  {:else if st?.entitlement?.status === 'Trial' && !young}
    <div class="small muted" style="margin-top: 10px">{t('Free trial until')} {date(st.entitlement.until)}</div>
  {/if}
{/snippet}

{#snippet subjects()}
  <div class="subjects">
    {#each areas as a}
      {@const c = counts[a.name] || { total: 0, done: 0 }}
      {@const look = subject(a.title)}
      <a class="subject tap" href={'#/area/' + enc(a.name)} style={look.style}>
        <span class="chip">{look.icon}</span>
        <b>{a.title}</b>
        <small>{c.total ? `${c.done} ${t('of')} ${c.total} ${t('lessons')}` : t('Coming soon')}</small>
        {#if c.total}
          {@const pct = Math.round((100 * c.done) / c.total)}
          <span class="sring" style="--p: {pct}" aria-label="{pct}%"><b>{pct}%</b></span>
        {/if}
      </a>
    {/each}
  </div>
{/snippet}

<div class="page">
  {#if young}
    {#if app.parentWaiting}<div class="row" style="justify-content: flex-end; margin-bottom: 10px"><button class="btn sm ghost" onclick={backToParent}>{t('Back to parent')}</button></div>{/if}
  {:else}
  <section class="hero home-hero">
    <div class="row between wrap" style="align-items: flex-start">
      <div>
        <div class="hello">{tf('Hello {name}!', { name: first() })} 👋</div>
        <div class="muted">{st?.learner?.grade || app.session?.profile?.learner?.grade || ''} · {t("Let's learn something new today")}</div>
      </div>
      {#if app.parentWaiting}
        <button class="btn sm sun" onclick={backToParent}>{t('Back to parent')}</button>
      {/if}
    </div>
    <div class="hero-stats">
      <div class="chip-stat"><span class="big">🔥 {act.streak}</span><span>{t(act.streak === 1 ? 'day in a row' : 'days in a row')}</span></div>
      <div class="chip-stat">
        <span class="ring" style="--p: {(100 * act.today) / act.goal}"><b>{act.today}/{act.goal}</b></span>
        <span>{t("today's goal")}</span>
      </div>
    </div>
    {@render notices()}
  </section>

  {/if}

  {#if loading || firstSync}
    <Loading />
    {#if firstSync}<p class="center muted">{t('Getting your lessons ready…')}</p>{/if}
  {:else if !areas.length}
    <Empty icon="📶" title={t('No lessons on this device yet')}>
      <p>{t('Connect to the internet and tap Sync.')}</p>
      <button class="btn" onclick={() => syncNow().then(load)} disabled={app.syncing}>{t(app.syncing ? 'Syncing…' : 'Sync now')}</button>
    </Empty>
  {:else}
    {#if young}
    <YoungHome name={first()} streak={act.streak} {today} practice={practice.questions.length} {due} lessons={subjects} />
    {@render notices()}
    {:else}
    <!-- Today: everything worth doing now, in one place. -->
    <section class="today">
      <div class="today-head"><h2>{t('Today')}</h2><span class="small muted">{new Date().toLocaleDateString(prefs().lang === 'sw' ? 'sw-KE' : 'en-KE', { weekday: 'long', day: 'numeric', month: 'short' })}</span></div>
      {#if resume}
        <a class="today-row" href={'#/lesson/' + enc(resume.l.name)}>
          <span class="today-ico play">▶</span>
          <span class="grow"><small>{t('Continue where you stopped')}</small><b>{resume.l.title}</b>
            <span class="bar" style="margin-top: 6px; display: block"><i style="width: {resume.p.progress || 0}%"></i></span></span>
        </a>
      {/if}
      <a class="today-row" href="#/review">
        <span class="today-ico">🎯</span>
        <span class="grow">
          <small>{t("Today's practice")}</small>
          <b>{practice.questions.length ? `${practice.questions.length} ${t('questions')} · ~${Math.max(1, Math.round(practice.questions.length * 0.5))} ${t('min')}` : t('All caught up')}</b>
        </span>
        {#if practice.questions.length}<span class="pill brand">{t('Go')}</span>{/if}
      </a>
      {#if due}
        <a class="today-row" href="#/work">
          <span class="today-ico">📝</span>
          <span class="grow"><small>{t('Assignments')}</small><b>{due} {t('to hand in')}</b></span>
        </a>
      {/if}
    </section>

    <div class="quick">
      <a class="quick-item" href="#/tutor" style="--c: #0b7a3d"><span class="chip">💬</span><b>{t('Ask Mwalimu')}</b><small>{t('Your tutor')}</small></a>
      <a class="quick-item" href="#/drill" style="--c: #2563eb"><span class="chip">🧮</span><b>{t('Maths drills')}</b><small>{t('Works offline')}</small></a>
      <a class="quick-item" href="#/work" style="--c: #ea580c"><span class="chip">📝</span><b>{t('Assignments')}</b><small>{due ? `${due} ${t('to do')}` : t('All done')}</small></a>
      <a class="quick-item" href="#/exam" style="--c: #b8211a"><span class="chip">📝</span><b>{t(examName(st?.learner?.grade || app.session?.profile?.learner?.grade))}</b><small>{t('A timed mixed paper')}</small></a>
    </div>

    <div class="section"><h2>{t('Learning areas')}</h2></div>
    {@render subjects()}
    {/if}

    <p class="small muted center" style="margin-top: 20px">
      {#if app.syncing}{t('Syncing…')}{:else}{t('Last synced')} {ago(app.lastSync || st?.last_sync)}{/if}
      {#if app.pending} · {app.pending} {t('waiting to send')}{/if}
      · <a href="#/sync">{t('Sync')}</a>
    </p>
  {/if}
</div>

<ParentGate bind:open={gate} mode="check" onpass={leave} />
