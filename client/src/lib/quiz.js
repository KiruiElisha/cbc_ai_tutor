/**
 * Mark a quiz on the device so the learner sees a result offline. The server marks
 * it again when it syncs; that score is the one that counts.
 * `answers`: { [question]: Set of option ids }
 */
export function markQuiz(questions, answers) {
  let correct = 0
  const rows = questions.map((q) => {
    const right = new Set(q.options.filter((o) => o.is_correct).map((o) => o.id))
    const chosen = answers[q.name] || new Set()
    const ok = right.size > 0 && right.size === chosen.size && [...right].every((id) => chosen.has(id))
    if (ok) correct++
    return { question: q.name, correct: ok, right: [...right] }
  })
  const score = questions.length ? Math.round((correct * 10000) / questions.length) / 100 : 0
  return { score, correct, total: questions.length, rows }
}

export function shuffle(list, seed) {
  const out = [...list]
  let s = [...String(seed)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) >>> 0
    const j = s % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** What Mwalimu says about a score: getting better comes first, whatever the score. `before` is the best earlier one. */
export function praise(score, before, pass = 50) {
  if (score >= 100) return ['happy', 'Every answer right. Hongera!', {}]
  if (before != null && score > before) return ['happy', 'You went from {a}% to {b}%. Your practice is working!', { a: Math.round(before), b: Math.round(score) }]
  if (score >= pass) return ['happy', 'Well done. You understand this topic.', {}]
  return ['calm', 'You finished the whole quiz. Read the reasons below, then try again.', {}]
}

/** A similar question from the server ({ question, options, answer, why }) as the screens show one. */
export function similarQuestion(q) {
  const s = q.similar
  if (!s?.question || s.options?.length !== 4 || !(s.answer >= 0 && s.answer < 4)) return null
  return { name: `${q.name}~similar`, question: s.question, why: s.why, options: s.options.map((text, i) => ({ id: String(i), text, is_correct: i === s.answer ? 1 : 0 })) }
}
