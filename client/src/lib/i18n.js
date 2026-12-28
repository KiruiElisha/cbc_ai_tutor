import { prefs } from './prefs.js'
import { LEARNER } from './sw-learner.js'

/**
 * Kiswahili for the screens children use (menus, Learn, Mwalimu, lessons, quizzes, practice).
 * Strings are written in English in the code and looked up here; anything without a
 * translation shows in English. Choose the language in More → Display.
 */
const SW = {
  // menus
  Learn: 'Jifunze', Mwalimu: 'Mwalimu', Assignments: 'Kazi', Progress: 'Maendeleo', More: 'Zaidi',
  // home
  Today: 'Leo', 'Continue where you stopped': 'Endelea ulipoachia', "Today's practice": 'Mazoezi ya leo',
  'All caught up': 'Umemaliza yote', questions: 'maswali', 'to hand in': 'za kukabidhi', Go: 'Anza',
  'Learning areas': 'Maeneo ya kujifunza', 'Coming soon': 'Inakuja hivi karibuni', lessons: 'masomo', of: 'kati ya',
  'Ask Mwalimu': 'Muulize Mwalimu', 'Your tutor': 'Mwalimu wako', 'Maths drills': 'Mazoezi ya hesabu',
  'Works offline': 'Hufanya kazi bila mtandao', 'A timed mixed paper': 'Karatasi ya mtihani yenye muda',
  'days in a row': 'siku mfululizo', 'day in a row': 'siku moja mfululizo', 'Free trial until': 'Majaribio ya bure hadi', min: 'dakika', "today's goal": 'lengo la leo', "Let's learn something new today": 'Tujifunze kitu kipya leo',
  'Last synced': 'Ilisawazishwa', Sync: 'Sawazisha', 'to do': 'za kufanya', 'All done': 'Zote zimekamilika',
  // Mwalimu
  'Ask Mwalimu anything…': 'Muulize Mwalimu chochote…', 'How should I help?': 'Nikusaidie vipi?',
  'Just a hint': 'Dokezo tu', 'Step by step': 'Hatua kwa hatua', Simpler: 'Kwa urahisi', 'Quiz me': 'Niulize maswali',
  'Check my work': 'Angalia kazi yangu', Kiswahili: 'Kiswahili', 'New chat': 'Mazungumzo mapya',
  'Mwalimu is thinking': 'Mwalimu anafikiri', 'Working it out carefully': 'Anafikiria kwa makini',
  'Almost there, thanks for waiting': 'Karibu tayari, asante kwa kusubiri', Listen: 'Sikiliza', Copy: 'Nakili',
  'Earlier chats': 'Mazungumzo ya awali', 'questions left today': 'maswali yamebaki leo',
  'Explain it more simply': 'Eleza kwa urahisi zaidi', 'Give me a practice question': 'Nipe swali la mazoezi',
  'Show me step by step': 'Nionyeshe hatua kwa hatua', 'Talking about': 'Tunazungumzia', 'Open lesson': 'Fungua somo',
  'Feeling unsafe? Call 116 (free)': 'Huko salama? Piga 116 (bure)',
  // lessons and quizzes
  Next: 'Endelea', Back: 'Rudi', 'Read to me': 'Nisomee', 'Stop reading': 'Acha kusoma',
  'Show the whole lesson on one page': 'Onyesha somo lote ukurasa mmoja', 'Show one part at a time': 'Onyesha sehemu moja moja',
  "I'm done, take the quiz": 'Nimemaliza, fanya jaribio', "I've finished this lesson": 'Nimemaliza somo hili',
  Practice: 'Mazoezi', 'Stuck? Ask Mwalimu': 'Umekwama? Muulize Mwalimu', 'Stuck? Get a hint': 'Umekwama? Pata dokezo',
  'Check my answer': 'Angalia jibu langu', 'Next question': 'Swali linalofuata', 'See my score': 'Ona alama zangu',
  'Correct!': 'Sahihi!', 'Not quite: the right answer is marked green.': 'Si sahihi: jibu sahihi lina rangi ya kijani.',
  'Learn this next': 'Jifunze hili sasa', 'Learn this again': 'Jifunze hili tena', Done: 'Nimemaliza',
  'Try again': 'Jaribu tena', 'Back to lessons': 'Rudi kwa masomo', 'Question': 'Swali',
  // welcome screen and Mwalimu's voice
  "Karibu! Learn it one piece at a time.": "Karibu! Jifunze kipande kwa kipande.",
  "Who is signing in?": "Nani anaingia?",
  "I am a learner": "Mimi ni mwanafunzi",
  "Sign in with your code and PIN": "Ingia kwa msimbo wako na PIN",
  "Parent": "Mzazi",
  "Follow progress and manage the plan": "Fuatilia maendeleo na simamia mpango",
  "Teacher": "Mwalimu wa shule",
  "Set work and record assessments": "Toa kazi na rekodi tathmini",
  "New here?": "Mgeni hapa?",
  "A parent opens the account, then adds each child. The trial is free.": "Mzazi hufungua akaunti, kisha huongeza kila mtoto. Majaribio ni bure.",
  "Create a free parent account": "Fungua akaunti ya mzazi bila malipo",
  "Lessons and quizzes for Grade 1 to 9. Once saved on the phone, they open without internet.": "Masomo na maswali ya Gredi 1 hadi 9. Yakihifadhiwa kwenye simu, hufunguka bila intaneti.",
  "A chapati cut into four equal pieces": "Chapati iliyokatwa vipande vinne sawa",
  "Piece": "Kipande",
  "Tap a piece of the chapati to eat it.": "Gusa kipande cha chapati ukile.",
  "You ate one piece out of four. That is one quarter.": "Umekula kipande kimoja kati ya vinne. Hiyo ni robo.",
  "Two quarters. That is the same as half!": "Robo mbili. Hiyo ni sawa na nusu!",
  "Three quarters. Only one quarter is left.": "Robo tatu. Imebaki robo moja tu.",
  "Four quarters make one whole. You ate it all!": "Robo nne ni chapati nzima. Umeimaliza yote!",
  "Reading speed": "Kasi ya kusoma",
  "Slow": "Polepole",
  "Normal": "Kawaida",
  "Fast": "Haraka",
  "Try it": "Jaribu",
  "Stop": "Simama",
  "Mwalimu's voice": "Sauti ya Mwalimu",
  "Read every answer aloud": "Soma kila jibu kwa sauti",
  "I speak in": "Ninazungumza kwa",
  "left today": "yamebaki leo",
  "Unsafe? Call 116, free": "Huko salama? Piga 116, bure",
  "Mwalimu is reading": "Mwalimu anasoma",
}

const lang = () => prefs().lang

export function t(text) {
  return lang() === 'sw' ? SW[text] ?? LEARNER[text] ?? text : text
}

/** A sentence with values in it: tf('Question {n} of {total}', { n: 1, total: 5 }). */
export function tf(text, values) {
  return t(text).replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all)
}
