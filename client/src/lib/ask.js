import { api, get } from './tauri.js'

/**
 * Ask Mwalimu. `onText(text)` gets the answer as it is written: the server keeps the text so far,
 * and it is asked for twice a second until the full answer comes back.
 */
export async function askMwalimu(question, onText) {
  const stream = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())).slice(0, 36)
  let waiting = true
  let longest = 0
  const poll = async () => {
    while (waiting) {
      await new Promise((r) => setTimeout(r, 500))
      if (!waiting) return
      try {
        const part = await get('tutor.partial', { stream })
        if (waiting && part?.text?.length > longest) {
          longest = part.text.length
          onText(part.text)
        }
      } catch {
        /* the full answer still comes back from ask */
      }
    }
  }
  poll()
  try {
    return await api('tutor.ask', { ...question, stream })
  } finally {
    waiting = false
  }
}
