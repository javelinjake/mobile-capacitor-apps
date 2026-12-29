import type { Career, Weekend } from '@ld/mudfest-core'
import { at, blocked, DAYS, freeCrews, GH, GW, KIT, muddyShare, oldestJob, raining, SLIDE, squareMud } from '@ld/mudfest-core'

/** The three bars at the top of a day, each 0 to 1. */
export interface Meters {
  mood: number
  mud: number
  lines: number
}

export function metersOf(w: Weekend): Meters {
  const waiting = w.stalls.reduce((sum, { type, line }) => sum + Math.max(0, line.length - KIT[type].serves), 0)
  return { mood: w.mood, mud: muddyShare(w), lines: Math.min(1, waiting / Math.max(1, w.people.length) * 1.8) }
}

/** What the one line under the field says: something to do, or that there is nothing to. `loud` wants doing now. */
export interface Line {
  text: string
  loud: boolean
}

export interface LineNeeds {
  weekend: Weekend
  career: Career
  /** What was just said, if it is still fresh. */
  note: string
  straw: boolean
}

const LONG_LINE = { bar: 'Long line for the bar.', loos: 'Long line for the loos.', chips: 'Long line for the chips.', slide: 'Long line for the slide. Worth it.' } as const

/** The line starts this many squares before the mud. */
const RUN_UP = 3

/**
 * The best line to show somebody who has never sent the tractor: straight through a lot of mud and out through the nearer
 * hedge, with nothing in the way. Null when it is all still grass, or there is no clear way out.
 */
export function bestPush(w: Weekend, least = 0.45): [[number, number], [number, number]] | null {
  let best: [[number, number], [number, number]] | null = null
  let most = 0
  for (let gy = 4; gy < GH - 1; gy++) {
    for (let gx = 1; gx < GW - 1; gx++) {
      if (w.boards[at(gx, gy)] || squareMud(w, gx, gy) <= least)
        continue
      const side = gx > GW / 2 ? 1 : -1
      const from = Math.min(GW - 1, Math.max(1, gx + 0.5 - side * RUN_UP))
      const to = side > 0 ? GW - 0.2 : 0.2
      if (blocked(w, from, gy + 0.5, to, gy + 0.5) || w.solid[at(Math.floor(from), gy)])
        continue
      let mud = 0
      for (let x = Math.floor(Math.min(from, to)); x <= Math.floor(Math.max(from, to)); x++)
        mud += squareMud(w, x, gy)
      if (mud > most) {
        most = mud
        best = [[from, gy + 0.5], [to, gy + 0.5]]
      }
    }
  }
  return best
}

const isStuck = (w: Weekend) => w.people.some(person => person.stuck > 0 && !person.gone)

/** The line to show for the tractor, or null: it has been learned, or something else is being explained first. */
export function tractorLesson({ weekend: w, career, straw }: Omit<LineNeeds, 'note'>) {
  if (straw || career.learned.includes('tractor') || w.t <= 25 || oldestJob(w) || (isStuck(w) && !career.learned.includes('pull')))
    return null
  return bestPush(w)
}

export function lineFor(needs: LineNeeds): Line {
  const { weekend: w, career, note, straw } = needs
  if (straw)
    return { text: 'Tap the worst of the mud', loud: true }
  const waiting = oldestJob(w)
  const free = freeCrews(w).length > 0
  if (waiting && !career.learned.includes('sign'))
    return { text: free ? 'Tap the yellow sign to send a crew' : 'All three crews are busy', loud: free }
  const stuck = isStuck(w)
  if (stuck && !career.learned.includes('pull'))
    return { text: 'Somebody’s stuck. Tap them to pull them out', loud: true }
  if (note)
    return { text: note, loud: false }
  if (waiting)
    return { text: free ? 'Send a crew' : 'All three crews are busy', loud: free }
  if (tractorLesson(needs))
    return { text: 'Draw a line through the mud to send the tractor', loud: true }
  if (stuck)
    return { text: 'Somebody’s stuck fast', loud: false }
  const slide = w.stalls.find(({ type, fill }) => type === 'slide' && fill < SLIDE.dry + 0.04)
  if (slide)
    return { text: 'The slide’s run dry. Drive some mud into it', loud: false }
  const longest = w.stalls.filter(stall => !stall.shut).sort((a, b) => b.line.length - a.line.length)[0]
  if (longest && longest.line.length > KIT[longest.type].serves + 6)
    return { text: LONG_LINE[longest.type], loud: false }
  const [soon] = DAYS[w.day].rain.filter(([from]) => from > w.t && from - w.t < 14)
  if (soon)
    return { text: 'Those are rain clouds', loud: false }
  if (raining(w))
    return { text: 'It’s raining. Of course it is', loud: false }
  return { text: 'All quiet. For now', loud: false }
}
