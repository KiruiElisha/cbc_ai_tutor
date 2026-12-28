import { app } from './app.svelte.js'
import { gradeNumber } from './maths.js'
import { prefs } from './prefs.js'

export const myGrade = () => app.session?.profile?.learner?.grade || ''

/** PP1 to Grade 3: children still learning to read get bigger, fewer and spoken choices. */
export const isYoung = (grade = myGrade()) => gradeNumber(grade) <= 3

/** Whether questions are read out by themselves: the learner's choice, or on for the youngest. */
export function readsQuestions() {
  const choice = prefs().readQuestions
  return choice === 'auto' ? isYoung() : choice === 'on'
}
