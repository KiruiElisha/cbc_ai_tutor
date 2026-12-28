import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

const kept = new Map()
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) }
const { clearDraft, loadDraft, saveDraft } = await import('./draft.js')
const { t, tf } = await import('./i18n.js')
const { praise, similarQuestion } = await import('./quiz.js')
const { todaysLesson } = await import('./today.js')
const { challenge, gameFor, GAMES, gamesFor, PARTS, timeInWords } = await import('./play.js')
const { drill, topicsFor } = await import('./maths.js')

const questions = [{ name: 'q1', options: [{ id: 'a' }, { id: 'b' }] }, { name: 'q2', options: [{ id: 'c' }, { id: 'd' }] }]

test('a quiz left half done comes back as it was, for that learner only', () => {
  saveDraft('S1', 'Q', { answers: { q1: new Set(['b']) }, checked: { q1: true }, step: 1, seed: 'x', spent: 40 })
  const d = loadDraft('S1', 'Q', questions)
  assert.deepEqual([[...d.answers.q1], d.checked, d.step, d.seed, d.spent], [['b'], { q1: true }, 1, 'x', 40])
  assert.equal(loadDraft('S2', 'Q', questions), null)
  assert.equal(loadDraft('S1', 'Q', questions, Date.now() + 8 * 86400000), null)
  assert.equal(loadDraft('S1', 'Q', [questions[1]]), null, 'the quiz changed')
  clearDraft('S1', 'Q')
  assert.equal(loadDraft('S1', 'Q', questions), null)
})

test('getting better is praised even when the score is still low', () => {
  assert.equal(praise(40, 20)[1], 'You went from {a}% to {b}%. Your practice is working!')
  assert.match(praise(40, 60)[1], /finished the whole quiz/)
  assert.match(praise(100, 100)[1], /Every answer right/)
})

test('a similar question is only offered when it is whole', () => {
  const similar = { question: 'x', options: ['1', '2', '3', '4'], answer: 2, why: 'w' }
  assert.equal(similarQuestion({ name: 'q', similar }).options[2].is_correct, 1)
  assert.equal(similarQuestion({ name: 'q', similar: { ...similar, options: ['1'] } }), null)
  assert.equal(similarQuestion({ name: 'q' }), null)
})

test("today's lesson: the one stopped part-way, else the area with the fewest done, never a locked one", () => {
  const areas = [
    { area: { name: 'M' }, lessons: [{ name: 'm1' }, { name: 'm2' }] },
    { area: { name: 'E' }, lessons: [{ name: 'e0', locked: 1 }, { name: 'e1' }] },
  ]
  assert.equal(todaysLesson(areas, {}).lesson.name, 'm1')
  assert.equal(todaysLesson(areas, { m1: { status: 'Completed' } }).lesson.name, 'e1')
  assert.equal(todaysLesson(areas, { m2: { status: 'Started', last_opened: '2026-01-01' } }).lesson.name, 'm2')
  const all = Object.fromEntries(['m1', 'm2', 'e1'].map((n) => [n, { status: 'Completed' }]))
  assert.equal(todaysLesson(areas, all), null)
})

test('a lesson gets the thing to play with that shows it', () => {
  const of = (area, topic, grade) => gameFor({ area, topic, grade })
  assert.equal(of('Mathematics', 'Fractions', 'Grade 4'), 'fractions')
  assert.equal(of('Mathematics', 'Time', 'Grade 2'), 'clock')
  assert.equal(of('Mathematics', 'Time, Distance and Speed', 'Grade 6'), null)
  assert.equal(of('Mathematics', 'Fractions', 'Grade 8'), null)
  assert.equal(of('Science and Technology', 'Plants', 'Grade 4'), 'plant')
  assert.equal(of('Religious Education', 'Creation of Plants and Animals', 'Grade 1'), null)
  assert.equal(of('English', 'Adverbs of time', 'Grade 2'), null)
})

test('every challenge can be done', () => {
  for (const grade of ['PP1', 'PP2', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 6']) {
    for (const { key } of gamesFor(grade)) {
      const parts = new Set()
      for (let n = 0; n < 40; n++) {
        const c = challenge(key, grade, n, 7)
        if (key === 'count') assert.ok(c.target >= 1 && c.target <= (c.tens ? 99 : 10))
        if (key === 'fractions') assert.ok(c.take >= 1 && c.take < c.of)
        if (key === 'money') assert.ok(c.cash.includes(1) && [...c.cash].reverse().reduce((left, x) => left % x, c.price) === 0)
        if (key === 'clock') assert.ok(c.hour >= 1 && c.hour <= 12 && c.minute % 5 === 0)
        if (key === 'plant' && n < 5) parts.add(c.part)
      }
      if (key === 'plant') assert.equal(parts.size, 5)
    }
  }
  assert.equal(timeInWords(12, 45), 'quarter to 1')
  assert.equal(timeInWords(3, 40), '20 minutes to 4')
})

test('Kiswahili covers the learner screens, with the same values in each sentence', async () => {
  const dir = new URL('../', import.meta.url)
  const files = ['screens/learner/', 'components/', 'components/play/', 'lib/'].flatMap((d) =>
    readdirSync(new URL(d, dir)).filter((f) => /\.(svelte|js)$/.test(f) && !/test\.js$/.test(f)).map((f) => d + f)).concat('App.svelte', 'screens/Settings.svelte')
  const texts = new Set(['Normal', 'Large', 'Extra large', 'Like the device', 'Light', 'Dark', 'Learner',
    'Homework', 'Assignment', 'Project', 'Quiz', 'Mwalimu Practice', 'Submitted', 'Reviewed', 'Returned', 'Late'])
  for (const f of files) {
    const source = readFileSync(new URL(f, dir), 'utf8')
    // Every quoted text inside t(…), tf(…) and word(…), up to the values.
    for (const call of source.matchAll(/(?<![\w.$])(?:t|tf|word)\(((?:'(?:[^'\\]|\\.)*'|"[^"]*"|[^'"(){}]|\((?:[^()'"]|'[^']*')*\))*)/g)) {
      const inside = call[1].replace(/===?\s*'[^']*'/g, '')
      for (const q of inside.matchAll(/'((?:[^'\\]|\\.)*)'|"([^"]*)"/g)) texts.add(q[1] ?? q[2])
    }
  }
  const badges = readFileSync(new URL('badges.js', import.meta.url), 'utf8')
  for (const b of badges.matchAll(/^  \['[\w-]+', '[^']+', '([^']+)', '([^']+)'/gm)) texts.add(b[1]).add(b[2])
  for (const g of Object.values(GAMES)) texts.add(g.title)
  for (const p of Object.values(PARTS)) texts.add(p)
  for (const g of ['PP1', 'Grade 3', 'Grade 6', 'Grade 8']) for (const x of topicsFor(g)) texts.add(x.title)
  assert.ok(texts.size > 200, `only found ${texts.size}`)

  const { LEARNER } = await import('./sw-learner.js')
  const i18n = readFileSync(new URL('i18n.js', import.meta.url), 'utf8')
  const missing = [...texts].filter((s) => /[a-z]{2}/i.test(s) && !(s in LEARNER) && !i18n.includes(`'${s}':`) && !i18n.includes(`"${s}":`) && !new RegExp(`[ {]${s.replace(/\W/g, '.')}: '`).test(i18n))
  assert.deepEqual(missing, [])
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join()
  for (const [en, sw] of Object.entries(LEARNER)) assert.equal(new Set(holes(sw).split(',')).size, new Set(holes(en).split(',')).size, en)

  kept.set('cbc:prefs', '{"lang":"sw"}')
  assert.equal(t('Try again'), 'Jaribu tena')
  assert.equal(tf('Question {n} of {total}', { n: 2, total: 4 }), 'Swali la 2 kati ya 4')
  assert.match(drill('Grade 1', 'count', 1, 1)[0].prompt, /^Anza kwa \d+ uhesabu mbele \d+/)
  kept.clear()
})
