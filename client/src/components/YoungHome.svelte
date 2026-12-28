<script>
  /**
   * Home for PP1 to Grade 3: one lesson to start, three other things to do, and Mwalimu who says it all
   * aloud. Every other lesson is behind one button. Older learners keep the full home.
   */
  import { onDestroy } from 'svelte'
  import { enc } from '../lib/router.svelte.js'
  import { t, tf } from '../lib/i18n.js'
  import { prefs } from '../lib/prefs.js'
  import { subject } from '../lib/subjects.js'
  import { canSpeak, speak, stopSpeaking } from '../lib/voice.js'
  import Icon from './Icon.svelte'
  import Mwalimu from './Mwalimu.svelte'

  let { name, streak, today, practice, due, lessons } = $props()
  let talking = $state(false)
  let all = $state(false)
  const look = $derived(subject(today?.area?.title))

  async function hear() {
    if (talking) {
      stopSpeaking()
      talking = false
      return
    }
    talking = true
    const words = [
      tf('Hello {name}!', { name }),
      today ? tf("Today's lesson is {title}. Tap the big yellow button to start.", { title: today.lesson.title }) : t('You have finished every lesson here. Well done!'),
      t('You can also play, practise, or talk to me.'),
    ]
    await speak(words.join('\n'), { lang: prefs().lang === 'sw' ? 'sw-KE' : 'en-KE' })
    talking = false
  }
  onDestroy(() => talking && stopSpeaking())
</script>

<section class="board">
  <div class="greet">
    <Mwalimu size={72} mood={talking ? 'talk' : 'happy'} />
    <h1>{tf('Hello {name}!', { name })}</h1>
    {#if canSpeak}<button class="hear" onclick={hear} aria-label={t(talking ? 'Stop' : 'Listen')}><Icon name={talking ? 'stop' : 'sound'} size={28} /></button>{/if}
  </div>
  {#if today}
    <a class="start" href={'#/lesson/' + enc(today.lesson.name)}>
      <span class="pic">{look.icon}</span>
      <span class="grow"><b>{t(today.progress ? 'Go on with your lesson' : "Start today's lesson")}</b><small>{today.lesson.title}</small></span>
      <span class="arrow" aria-hidden="true">▶</span>
    </a>
  {:else}
    <p>{t('You have finished every lesson here. Well done!')}</p>
  {/if}
  {#if streak > 1}<div class="streak">🔥 {streak} {t('days in a row')}</div>{/if}
</section>

<div class="tiles">
  <a href="#/play" style="--c: #ea580c"><span>🥭</span><b>{t('Play')}</b></a>
  <a href="#/review" style="--c: #2563eb"><span>🎯</span><b>{t('Practice')}</b>{#if practice}<i>{practice}</i>{/if}</a>
  <a href="#/tutor" style="--c: #0b7a3d"><span class="owl"><Mwalimu size={54} /></span><b>{t('Ask Mwalimu')}</b></a>
</div>
{#if due}
  <a class="card tap row" href="#/work" style="margin-top: 12px"><span style="font-size: 1.8rem">📝</span><b class="grow">{due} {t('to hand in')}</b></a>
{/if}

<button class="btn ghost block" style="margin: 16px 0" onclick={() => (all = !all)} aria-expanded={all}>{t(all ? 'Hide the other lessons' : 'See all lessons')}</button>
{#if all}{@render lessons()}{/if}

<style>
  .board { background: var(--board); color: #fff; border-radius: 22px; padding: 18px; display: grid; gap: 16px; margin-bottom: 14px; }
  .greet { display: flex; align-items: center; gap: 14px; }
  h1 { flex: 1; margin: 0; font: 700 1.7rem/1.25 var(--display); color: #fff; overflow-wrap: anywhere; }
  .hear { width: 60px; height: 60px; border-radius: 50%; border: 3px solid rgb(255 255 255 / 0.6); background: none; color: #fff; display: grid; place-items: center; cursor: pointer; flex-shrink: 0; }
  .start { display: flex; align-items: center; gap: 14px; background: #f59e0b; color: #1f1300; border-radius: 18px; padding: 16px; min-height: 96px; text-decoration: none; }
  .start b { display: block; font: 700 1.35rem/1.25 var(--display); }
  .start small { display: block; font-size: 1rem; margin-top: 4px; }
  .pic { font-size: 2.6rem; line-height: 1; }
  .arrow { font-size: 1.5rem; }
  .streak { font-weight: 700; }
  .tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .tiles a { position: relative; display: grid; justify-items: center; align-content: center; gap: 8px; min-height: 128px; padding: 14px 6px; border-radius: 20px; text-align: center; text-decoration: none; color: var(--ink); background: color-mix(in srgb, var(--c) 14%, var(--card)); font-size: 1.05rem; line-height: 1.2; }
  .tiles span { font-size: 2.9rem; line-height: 54px; height: 54px; }
  .tiles i { position: absolute; top: 10px; right: 10px; min-width: 28px; height: 28px; padding: 0 6px; border-radius: 99px; background: var(--ke-red); color: #fff; font: 700 0.95rem/28px var(--display); }
</style>
