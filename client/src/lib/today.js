/**
 * The one lesson to offer first: the one stopped part-way, else the next one in the learning area
 * with the fewest lessons done, so a child moves through all of them.
 * `areas`: [{ area, lessons }] in order; `done`: progress by lesson name.
 */
export function todaysLesson(areas, done) {
  let open = null
  let next = null
  for (const { area, lessons } of areas) {
    const finished = lessons.filter((l) => done[l.name]?.status === 'Completed').length
    for (const l of lessons) {
      const p = done[l.name]
      if (l.locked || !p || p.status === 'Completed') continue
      if (!open || String(p.last_opened) > String(open.progress.last_opened)) open = { lesson: l, area, progress: p }
    }
    const first = lessons.find((l) => !l.locked && done[l.name]?.status !== 'Completed')
    if (first && (!next || finished < next.finished)) next = { lesson: first, area, finished }
  }
  if (open) return open
  return next && { lesson: next.lesson, area: next.area, progress: null }
}
