import type { Career, Weekend } from '@ld/mudfest-core'
import { at, DAYS, freeCrews, GH, GW, KIT, muddyShare, oldestJob, raining, SLIDE, squareMud } from '@ld/mudfest-core'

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

/** The worst square of mud nobody has boarded over, or null when it is all still grass. */
export function worstMud(w: Weekend, least = 0.45): [number, number] | null {
  let worst: [number, number] | null = null
  let most = least
  for (let gy = 4; gy < GH - 1; gy++) {
    for (let gx = 1; gx < GW - 1; gx++) {
      const mud = w.boards[at(gx, gy)] || w.solid[at(gx, gy)] ? 0 : squareMud(w, gx, gy)
      if (mud > most) {
        most = mud
        worst = [gx + 0.5, gy + 0.5]
      }
    }
  }
  return worst
}

export function lineFor({ weekend: w, career, note, straw }: LineNeeds): Line {
  if (straw)
    return { text: 'Tap the worst of the mud', loud: true }
  const waiting = oldestJob(w)
  const free = freeCrews(w).length > 0
  if (waiting && !career.learned.includes('sign'))
    return { text: free ? 'Tap the yellow sign to send a crew' : 'All three crews are busy', loud: free }
  const stuck = w.people.some(person => person.stuck > 0 && !person.gone)
  if (stuck && !career.learned.includes('pull'))
    return { text: 'Somebody’s stuck. Tap them to pull them out', loud: true }
  if (note)
    return { text: note, loud: false }
  if (waiting)
    return { text: free ? 'Send a crew' : 'All three crews are busy', loud: free }
  if (!career.learned.includes('tractor') && w.t > 25 && worstMud(w))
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
