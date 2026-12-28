import { prefs } from './prefs.js'

/**
 * Talking to Mwalimu. Answers are read in the natural voice the server makes when CBC Settings
 * has one set up, and in the device's own voice otherwise (offline, lessons, or none set up).
 *
 * - Listening uses SpeechRecognition (Chrome, Edge, Android WebView and Safari have it; some
 *   desktop WebViews do not, and the mic button is then hidden).
 * - Reading aloud on the device uses speechSynthesis, which every supported platform has. It is
 *   given one sentence at a time with a breath in between: engines rush through long text, and
 *   Chrome stops part-way through it.
 */

const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

export const canListen = !!Recognition
export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Kiswahili words common enough that a reply with several of them is Kiswahili. */
const SWAHILI = /\b(na|ya|wa|kwa|ni|za|katika|hii|hiyo|kuwa|sana|pia|lakini|jibu|swali|habari|mwalimu|nieleze|tafadhali)\b/gi

export function looksSwahili(text) {
  const words = (text || '').split(/\s+/).length || 1
  return (text.match(SWAHILI) || []).length / words > 0.12
}

/**
 * Listen once. `onText(text, final)` gets the words as they are heard; the returned function
 * stops listening. `lang` is a BCP 47 tag such as 'en-KE' or 'sw-KE'.
 */
export function listen({ lang = 'en-KE', onText, onEnd, onError }) {
  if (!Recognition) {
    onError?.('Voice typing is not available on this device.')
    return () => {}
  }
  const rec = new Recognition()
  rec.lang = lang
  rec.interimResults = true
  rec.continuous = false
  rec.maxAlternatives = 1
  rec.onresult = (e) => {
    let text = ''
    let final = false
    for (const result of e.results) {
      text += result[0].transcript
      final = result.isFinal
    }
    onText?.(text.trim(), final)
  }
  rec.onerror = (e) => {
    const reason = {
      'not-allowed': 'Allow the microphone for this app to speak your question.',
      'service-not-allowed': 'Allow the microphone for this app to speak your question.',
      'no-speech': "I didn't hear anything. Tap the mic and speak.",
      network: 'Voice typing needs the internet on this device.',
    }[e.error]
    if (e.error !== 'aborted') onError?.(reason || 'Voice typing stopped. Try again.')
  }
  rec.onend = () => onEnd?.()
  try {
    rec.start()
  } catch {
    onError?.('Voice typing could not start. Try again.')
  }
  return () => {
    try {
      rec.stop()
    } catch {
      /* already stopped */
    }
  }
}

/**
 * How fast to read, by the speed chosen in Mwalimu's voice settings. `device` is for the phone's
 * engine, which is hurried at its own 1.0; `natural` is for the server's voice, already unhurried.
 */
export const SPEEDS = {
  slow: { device: 0.65, natural: 0.85, pause: 1.5 },
  normal: { device: 0.8, natural: 1, pause: 1 },
  fast: { device: 1, natural: 1.15, pause: 0.6 },
}
const speed = () => SPEEDS[prefs().voiceSpeed] || SPEEDS.normal

const SENTENCE_PAUSE = 350
const PARAGRAPH_PAUSE = 700
const LONGEST = 200

/** What a reply sounds like read out: no Markdown marks or emoji, sums in words, one paragraph a line. */
export function speechText(markdown, swahili = looksSwahili(markdown)) {
  const say = swahili
    ? { over: 'juu ya', times: 'mara', equals: 'ni sawa na', plus: 'kujumlisha', minus: 'kutoa', divided: 'kugawanya kwa', percent: 'asilimia $1', kes: 'shilingi ' }
    : { over: 'over', times: 'times', equals: 'equals', plus: 'plus', minus: 'minus', divided: 'divided by', percent: '$1 percent', kes: 'shillings ' }
  return (markdown || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/(\d)\s*\*\s*(?=\d)/g, `$1 ${say.times} `)
    .replace(/^\s*[-*_]{3,}\s*$/gm, '')
    .replace(/[*_`>|#]/g, '')
    .replace(/^\s*(\d+)[.)]\s+/gm, '$1: ')
    .replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}\u200d\ufe0f]/gu, '')
    .replace(/\b(?:KES|Ksh)\.?\s*(?=\d)/gi, say.kes)
    .replace(/(\d)\s*\/\s*(?=\d)/g, `$1 ${say.over} `)
    .replace(/(\d)\s*[x×]\s*(?=\d)/g, `$1 ${say.times} `)
    .replace(/(\d)\s*÷\s*(?=\d)/g, `$1 ${say.divided} `)
    .replace(/(\d)\s*\+\s*(?=\d)/g, `$1 ${say.plus} `)
    .replace(/(\d)\s+[-−–]\s+(?=\d)/g, `$1 ${say.minus} `)
    .replace(/\s*=\s*/g, ` ${say.equals} `)
    .replace(/(\d+(?:\.\d+)?)\s*%/g, say.percent)
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}

/** A word that ends a sentence ("home." but not "3.5", "Mr." or a step's "1:"). */
const ends = (word) => /[.!?…:;]["')\]”’]*$/.test(word) && !/^(?:\d+:|(?:Mr|Mrs|Ms|Dr|St|No|e\.g|i\.e)\.)$/i.test(word)

/**
 * Text as the pieces to read one at a time: a sentence each (long ones cut at a comma), with the
 * pause to leave after it and the index of its first word in the whole text.
 */
export function pieces(text) {
  const out = []
  let at = 0
  for (const line of (text || '').split('\n')) {
    let words = []
    let size = 0
    const close = (pause) => {
      if (!words.length) return
      out.push({ text: words.join(' '), first: at - words.length, pause })
      words = []
      size = 0
    }
    for (const word of line.split(/\s+/).filter(Boolean)) {
      words.push(word)
      size += word.length + 1
      at++
      if (ends(word)) close(SENTENCE_PAUSE)
      else if (size > LONGEST || (size > LONGEST / 2 && word.endsWith(','))) close(80)
    }
    close(PARAGRAPH_PAUSE)
    if (out.length) out[out.length - 1].pause = PARAGRAPH_PAUSE
  }
  return out
}

// Where a voice comes from, best first: the nearest accents to a Kenyan classroom.
const REGIONS = { en: ['KE', 'TZ', 'NG', 'ZA', 'GB'], sw: ['KE', 'TZ'] }

/** The most natural of the device's voices for a language, or null when it has none. */
export function bestVoice(voices, lang) {
  const base = lang.split('-')[0]
  const score = (v) => {
    const region = REGIONS[base]?.indexOf((v.lang || '').split(/[-_]/)[1]?.toUpperCase())
    let n = region >= 0 ? 10 - region * 2 : 0
    // The names engines give their better voices, and the robotic ones.
    if (/natural|neural|premium|enhanced/i.test(v.name)) n += 20
    else if (/google|siri/i.test(v.name)) n += 5
    if (/compact|espeak|eloquence/i.test(`${v.name} ${v.voiceURI}`)) n -= 20
    return n
  }
  return voices
    .filter((v) => (v.lang || '').split(/[-_]/)[0].toLowerCase() === base)
    .reduce((best, v) => (best && score(best) >= score(v) ? best : v), null)
}

// Some browsers load their voices only once asked.
if (canSpeak) window.speechSynthesis.getVoices()

// --- one thing is read at a time: starting or stopping makes every earlier run stop itself ------

let run = 0
let release = null // ends the wait a run is in
let utterance = null // kept here: Chrome drops an utterance nothing points to, with its events
let player = null

const wait = (start) =>
  new Promise((resolve) => {
    release = resolve
    start(resolve)
  })

export function stopSpeaking() {
  run++
  if (canSpeak) window.speechSynthesis.cancel()
  player?.pause()
  release?.()
  release = null
}

async function sayOnDevice(id, text, lang, onWord) {
  if (!canSpeak) return
  const synth = window.speechSynthesis
  const { device, pause } = speed()
  const voices = synth.getVoices()
  const voice = bestVoice(voices, lang) || bestVoice(voices, 'en-KE')
  for (const piece of pieces(text)) {
    if (id !== run) return
    await wait((done) => {
      const u = new SpeechSynthesisUtterance(piece.text)
      utterance = u
      u.lang = voice?.lang || lang
      u.voice = voice
      u.rate = device
      u.onend = done
      u.onerror = done
      if (onWord) {
        const starts = []
        let at = 0
        for (const w of piece.text.split(' ')) {
          starts.push(at)
          at += w.length + 1
        }
        u.onstart = () => id === run && onWord(piece.first)
        u.onboundary = (e) => {
          if (id !== run || (e.name && e.name !== 'word')) return
          let i = starts.length - 1
          while (i > 0 && starts[i] > e.charIndex) i--
          onWord(piece.first + i)
        }
      }
      synth.speak(u)
    })
    if (id !== run) return
    await wait((done) => setTimeout(done, piece.pause * pause))
  }
}

// --- the natural voice --------------------------------------------------------------------------

const NATURAL_WAIT = 15000
let naturalRestsUntil = 0

/** A tenth of a second of silence. Played on the learner's tap, it lets iPhones play what comes later. */
function silence() {
  const bytes = new Uint8Array(44 + 800).fill(128, 44)
  const view = new DataView(bytes.buffer)
  const put = (at, s) => [...s].forEach((c, i) => (bytes[at + i] = c.charCodeAt(0)))
  put(0, 'RIFF')
  view.setUint32(4, 36 + 800, true)
  put(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, 8000, true)
  view.setUint32(28, 8000, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  put(36, 'data')
  view.setUint32(40, 800, true)
  return new Blob([bytes], { type: 'audio/wav' })
}

function play(blob) {
  const url = URL.createObjectURL(blob)
  player.src = url
  player.playbackRate = speed().natural
  return wait((done) => {
    player.onended = () => done(true)
    player.onerror = () => done(false)
    player.play().catch(() => done(false))
  }).finally(() => URL.revokeObjectURL(url))
}

/** One part from the server, or null when it has no voice, fails or takes too long. */
async function part(natural, i) {
  try {
    const got = await Promise.race([natural(i), new Promise((resolve) => setTimeout(resolve, NATURAL_WAIT, null))])
    if (got?.audio) {
      const bytes = Uint8Array.from(atob(got.audio), (c) => c.charCodeAt(0))
      return { blob: new Blob([bytes], { type: got.mime }), texts: got.texts }
    }
  } catch {
    /* the device's voice reads it instead */
  }
  naturalRestsUntil = Date.now() + 5 * 60 * 1000
  return null
}

/** Reads with the server's voice. Returns what is left for the device to read, or '' when done. */
async function sayNaturally(id, natural, text) {
  if (Date.now() < naturalRestsUntil) return text
  if (!player) player = new Audio()
  play(silence())
  let now = await part(natural, 0)
  if (id !== run || !now) return text
  const { texts } = now
  for (let i = 0; i < texts.length; i++) {
    if (!now) return texts.slice(i).join('\n')
    const next = i + 1 < texts.length ? part(natural, i + 1) : null
    const played = await play(now.blob)
    if (id !== run) return ''
    if (!played) return texts.slice(i).join('\n')
    now = await next
    if (id !== run) return ''
  }
  return ''
}

/**
 * Read a reply aloud, stopping anything already being read. Resolves when it has finished.
 * `natural(i)` fetches part i in the server's voice: { audio (base64), mime, texts (every part) }.
 */
export async function speak(text, { lang, natural } = {}) {
  stopSpeaking()
  const id = run
  const swahili = lang ? lang.startsWith('sw') : looksSwahili(text)
  let left = text
  if (natural) left = await sayNaturally(id, natural, text)
  if (id !== run || !left) return
  await sayOnDevice(id, speechText(left, swahili), swahili ? 'sw-KE' : 'en-KE')
}

/**
 * Read short pieces one after the other, such as a question and its answers: `onItem(i)` gets the
 * index of the one being said, then -1. Resolves when done or stopped.
 */
export async function speakList(items, { lang = 'en-KE', onItem } = {}) {
  stopSpeaking()
  const id = run
  for (let i = 0; i < items.length; i++) {
    onItem?.(i)
    await sayOnDevice(id, speechText(items[i], lang.startsWith('sw')), lang)
    if (id !== run) return
  }
  onItem?.(-1)
}

/**
 * Read text aloud word by word for read-along: `onWord(i)` gets the index of the word being
 * said (in `text.split(/\s+/)`), so the screen can light it up. Resolves when done or stopped.
 */
export async function readAlong(text, { lang, onWord } = {}) {
  stopSpeaking()
  const id = run
  await sayOnDevice(id, text.replace(/\s+/g, ' ').trim(), lang || (looksSwahili(text) ? 'sw-KE' : 'en-KE'), onWord)
  if (id === run) onWord?.(-1)
}
