/**
 * A quiz half done, kept on the device: leaving to ask Mwalimu, a phone call or a closed app must
 * not cost a child their answers. One draft for each learner and quiz, for a week.
 */
const KEEP = 7 * 86400000
const key = (student, quiz) => `cbc:quiz-draft:${student || 'learner'}:${quiz}`

export function saveDraft(student, quiz, { answers, checked, step, seed, spent }) {
  const chosen = Object.fromEntries(Object.entries(answers).map(([q, set]) => [q, [...set]]))
  try {
    localStorage.setItem(key(student, quiz), JSON.stringify({ answers: chosen, checked, step, seed, spent, at: Date.now() }))
  } catch {
    /* private window: the quiz still works, it just starts again after leaving */
  }
}

/** The draft, or null when there is none worth going back to or the quiz has changed since. */
export function loadDraft(student, quiz, questions, now = Date.now()) {
  try {
    const d = JSON.parse(localStorage.getItem(key(student, quiz)) || 'null')
    if (!d || now - d.at > KEEP) return null
    const ids = new Map(questions.map((q) => [q.name, new Set(q.options.map((o) => o.id))]))
    const entries = Object.entries(d.answers).filter(([, chosen]) => chosen.length)
    if (!entries.length || entries.some(([q, chosen]) => !ids.has(q) || chosen.some((id) => !ids.get(q).has(id)))) return null
    return {
      answers: Object.fromEntries(entries.map(([q, chosen]) => [q, new Set(chosen)])),
      checked: d.checked || {},
      step: Math.min(Math.max(d.step || 0, 0), questions.length - 1),
      seed: d.seed,
      spent: d.spent || 0,
    }
  } catch {
    return null
  }
}

export function clearDraft(student, quiz) {
  try {
    localStorage.removeItem(key(student, quiz))
  } catch {
    /* nothing was kept */
  }
}
