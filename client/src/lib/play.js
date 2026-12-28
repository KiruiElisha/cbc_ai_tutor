import { gradeNumber, rng } from './maths.js'

/**
 * The things to touch and move (components/play): which one suits a lesson, and the challenges in
 * each. All of it is on the device, so it works offline and uses no Mwalimu questions.
 */
export const GAMES = {
  count: { icon: '🥭', title: 'Counting', from: -1, to: 3 },
  fractions: { icon: '🫓', title: 'Fractions', from: 2, to: 6 },
  money: { icon: '🪙', title: 'Shillings', from: 1, to: 6 },
  clock: { icon: '🕒', title: 'Telling the time', from: 1, to: 6 },
  plant: { icon: '🌱', title: 'Parts of a plant', from: -1, to: 6 },
}

export function gamesFor(grade) {
  const g = gradeNumber(grade)
  return Object.entries(GAMES).filter(([, x]) => g >= x.from && g <= x.to).map(([key, x]) => ({ key, ...x }))
}

/** The one that shows what a lesson teaches, or null. Topics are named as KICD names them. */
export function gameFor({ area = '', topic = '', title = '', grade = '' }) {
  const about = `${topic} ${title}`.toLowerCase()
  let key = null
  if (/math/i.test(area)) {
    if (/fraction/.test(about)) key = 'fractions'
    else if (/money|shilling/.test(about)) key = 'money'
    else if (/\btime\b|\bclock/.test(about) && !/distance|speed/.test(about)) key = 'clock'
    else if (/whole number|number concept|counting|place value/.test(about)) key = 'count'
  } else if (/science|environmental/i.test(area) && /\bplants?\b/.test(about)) key = 'plant'
  return key && gamesFor(grade).some((x) => x.key === key) ? key : null
}

const pick = (r, list) => list[Math.floor(r() * list.length)]
const between = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1))

const THINGS = [['A pencil', 10], ['A banana', 5], ['A mandazi', 15], ['An egg', 20], ['An exercise book', 45], ['A loaf of bread', 65], ['A packet of milk', 60], ['A ball', 250], ['A school bag', 1200]]

export const PARTS = {
  roots: 'Roots hold the plant in the soil and take in water.',
  stem: 'The stem holds the plant up and carries water to the leaves.',
  leaf: 'Leaves use sunlight to make food for the plant.',
  flower: 'Flowers make seeds.',
  fruit: 'The fruit holds the seeds and keeps them safe.',
}

/** Challenge number `n` of a game for a grade. The same seed gives the same one. */
export function challenge(game, grade, n, seed) {
  const g = gradeNumber(grade)
  const r = rng(`${seed}:${game}:${n}`)
  switch (game) {
    case 'count':
      return g <= 1 ? { target: between(r, 2, g < 1 ? 5 : 10), tens: false } : { target: between(r, 11, g === 2 ? 50 : 99), tens: true }
    case 'fractions': {
      const of = pick(r, g <= 2 ? [2, 4] : g === 3 ? [2, 3, 4, 8] : [3, 4, 5, 6, 8, 10])
      return { of, take: between(r, 1, of - 1) }
    }
    case 'money': {
      const top = g <= 1 ? 20 : g === 2 ? 65 : g === 3 ? 250 : 1200
      const [thing, price] = pick(r, THINGS.filter(([, p]) => p <= top))
      return { thing, price, cash: [1, 5, 10, 20, 50, 100, 200, 500, 1000].filter((c) => c <= Math.max(price, 20)) }
    }
    case 'clock':
      return { hour: between(r, 1, 12), minute: g <= 1 ? 0 : g === 2 ? pick(r, [0, 30]) : g === 3 ? pick(r, [0, 15, 30, 45]) : between(r, 0, 11) * 5 }
    case 'plant': {
      // Every part once before any comes again.
      const parts = Object.keys(PARTS)
      const first = Math.floor(rng(`${seed}:plant`)() * parts.length)
      return { part: parts[(first + n * 2) % parts.length] }
    }
  }
  throw new Error('unknown game ' + game)
}

/** A clock time in words: "half past 3", "20 minutes to 5". */
export function timeInWords(hour, minute) {
  const next = (hour % 12) + 1
  if (minute === 0) return `${hour} o'clock`
  if (minute === 15) return `quarter past ${hour}`
  if (minute === 30) return `half past ${hour}`
  if (minute === 45) return `quarter to ${next}`
  return minute < 30 ? `${minute} minutes past ${hour}` : `${60 - minute} minutes to ${next}`
}
