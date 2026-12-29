import type { FloatersOptions } from '@ld/game'
import type { FieldEvent, Weekend } from '@ld/mudfest-core'

export type FloaterKind = 'pop' | 'run' | 'fun' | 'dirt'

/** Words that jump out of the field. Styled by `.mf-float` in base.css. */
export const FLOATS: FloatersOptions<FloaterKind> = {
  className: 'mf-float',
  pool: 12,
  kinds: { pop: { px: 60, ms: 850 }, run: { px: 90, ms: 1200, peak: 1.6 }, fun: { px: 64, ms: 1200 }, dirt: { px: 46, ms: 900 } },
}

export interface Float {
  x: number
  y: number
  high: number
  text: string
  kind: FloaterKind
}

const RUNS = ['Pop!', 'Pop pop!', 'Pop ×3!', 'Pop ×4!', 'Pop ×5!']

/** What to say about something that just happened, and where. Most things say nothing: the field already shows them. */
export function floatFor(event: FieldEvent, w: Weekend): Float | null {
  switch (event.kind) {
    case 'pop': {
      const text = RUNS[event.run - 1] ?? `Pop ×${event.run}!!`
      return { x: event.x, y: event.y, high: 1, text: event.run === 1 && event.wellie ? 'Pop! No wellie' : text, kind: event.run > 1 ? 'run' : 'pop' }
    }
    case 'ride':
      // Only the ones worth shouting about: a new longest slide of the day.
      return event.metres >= w.tally.longest && event.metres > 8 && w.tally.rides > 2 ? { x: event.x, y: event.y, high: 0.8, text: `${Math.round(event.metres)} metres!`, kind: 'fun' } : null
    case 'splosh':
      return { x: event.x, y: event.y, high: 2, text: 'SPLOSH', kind: 'run' }
    case 'tip':
      return event.gone && event.amount > 0.6 ? { x: event.x, y: event.y, high: 0.8, text: event.amount > 2.5 ? 'All gone!' : 'Gone!', kind: 'dirt' } : null
    default:
      return null
  }
}
