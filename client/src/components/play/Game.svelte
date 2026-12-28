<script>
  /**
   * Something to touch and move, with one challenge at a time. Mwalimu says what to do, and is
   * pleased when it is done; nothing is marked, and there is no way to lose.
   */
  import { onDestroy } from 'svelte'
  import { t, tf } from '../../lib/i18n.js'
  import { challenge, PARTS, timeInWords } from '../../lib/play.js'
  import { prefs } from '../../lib/prefs.js'
  import { canSpeak, speak, stopSpeaking } from '../../lib/voice.js'
  import { myGrade, readsQuestions } from '../../lib/young.js'
  import Icon from '../Icon.svelte'
  import Mwalimu from '../Mwalimu.svelte'
  import Clock from './Clock.svelte'
  import Count from './Count.svelte'
  import Fractions from './Fractions.svelte'
  import Money from './Money.svelte'
  import Plant from './Plant.svelte'

  let { game } = $props()
  const seed = Date.now()
  const swahili = prefs().lang === 'sw'
  let n = $state(0)
  let done = $state(false)
  let note = $state('') // what the board itself says now, e.g. "You have KES 25"
  let talking = $state(false)
  const now = $derived(challenge(game, myGrade(), n, seed))
  const Board = $derived({ count: Count, fractions: Fractions, money: Money, clock: Clock, plant: Plant }[game])

  const digital = (h, m) => `${h}:${String(m).padStart(2, '0')}`
  const task = $derived.by(() => {
    if (game === 'count') return tf(now.tens ? 'Make {n} with tens and ones.' : 'Put {n} mangoes in the basket.', { n: now.target })
    if (game === 'fractions') return tf('Eat {a}/{b} of the chapati.', { a: now.take, b: now.of })
    if (game === 'money') return tf('{thing} costs KES {price}. Pay with the exact money.', { thing: t(now.thing), price: now.price })
    if (game === 'clock') return tf('Show {time} on the clock.', { time: swahili ? digital(now.hour, now.minute) : timeInWords(now.hour, now.minute) })
    return tf('Which part does this? {job} Tap it.', { job: t({ roots: 'Holds the plant in the soil and takes in water.', stem: 'Holds the plant up and carries water to the leaves.', leaf: 'Uses sunlight to make food.', flower: 'Makes seeds.', fruit: 'Holds the seeds and keeps them safe.' }[now.part]) })
  })
  const won = $derived.by(() => {
    if (game === 'count') return now.tens ? tf('{a} tens and {b} ones make {n}.', { a: Math.floor(now.target / 10), b: now.target % 10, n: now.target }) : tf('You counted {n}!', { n: now.target })
    if (game === 'fractions') return tf('You ate {a} of the {b} equal pieces. That is {a}/{b}.', { a: now.take, b: now.of })
    if (game === 'money') return tf('That makes KES {price} exactly.', { price: now.price })
    if (game === 'clock') return tf('That is {time}.', { time: swahili ? digital(now.hour, now.minute) : timeInWords(now.hour, now.minute) })
    return t(PARTS[now.part])
  })
  const line = $derived(done ? `${t('Correct!')} ${won}` : note || task)

  async function say(text) {
    stopSpeaking()
    talking = true
    await speak(text, { lang: swahili ? 'sw-KE' : 'en-KE' })
    talking = false
  }
  function hush() {
    if (talking) stopSpeaking()
    talking = false
  }
  function win() {
    if (done) return
    done = true
    note = ''
    hush()
    if (canSpeak && readsQuestions()) say(`${t('Correct!')} ${won}`)
  }
  function next() {
    hush()
    n++
    done = false
    note = ''
    if (canSpeak && readsQuestions()) say(task)
  }
  onDestroy(hush)
</script>

<div class="game">
  <div class="says">
    <Mwalimu size={52} mood={talking ? 'talk' : done ? 'happy' : 'calm'} />
    <p aria-live="polite">{#if note && !done}<b>{task}</b><br />{/if}{line}</p>
    {#if canSpeak}
      <button class="hear" onclick={() => (talking ? hush() : say(done ? line : task))} aria-label={t(talking ? 'Stop' : 'Listen')}><Icon name={talking ? 'stop' : 'sound'} /></button>
    {/if}
  </div>
  {#key n}
    <Board challenge={now} locked={done} onwin={win} onnote={(text) => (note = text)} />
  {/key}
  {#if done}<button class="btn sun block" onclick={next}>{t('Next one')}</button>{/if}
</div>

<style>
  .game { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; background: var(--board); color: #fff; border-radius: 20px; padding: 18px; }
  .says { display: flex; align-items: center; gap: 12px; }
  .says p { flex: 1; margin: 0; font: 400 1.12rem/1.45 var(--display); min-height: 3em; align-content: center; }
  .hear { width: 48px; height: 48px; border-radius: 50%; border: 2px solid rgb(255 255 255 / 0.55); background: none; color: #fff; display: grid; place-items: center; cursor: pointer; flex-shrink: 0; }
</style>
