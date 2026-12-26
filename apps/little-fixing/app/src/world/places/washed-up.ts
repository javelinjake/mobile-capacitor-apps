import type { Beach } from '@ld/little-fixing-core'
import type { Moment, Sprite } from './types'
import { lyingAt, rooms } from '@ld/little-fixing-core'
import { paintBit, paintFind, paintGlint } from '../art/beach/lying'
import { scatter } from '../art/paint'

/** What the tide has left, wherever it left it: the thing itself, small, and a bit of sand over the best ones. */

const TILE = 16
/** Which of the things there are is lying here, by its picture. */
function lookOf({ save }: Pick<Moment, 'save'>, beach: Beach, spot: number): string | null {
  const washed = lyingAt(save, beach, spot)
  return washed && ('find' in washed ? `find ${washed.find}` : `bit ${washed.bit}`)
}

/** One sprite for each place that something can be, and a glint for it. */
export function washedUp(beach: Beach): Sprite[] {
  return rooms[beach].things.flatMap(({ use, at: [tile] }): Sprite[] => {
    if (use.kind !== 'washed-up' || !tile)
      return []
    const { spot } = use
    // Nobody lays things out in rows.
    const x = tile.x * TILE - 1 + Math.round((scatter(spot, 1, 201) - 0.5) * 3)
    const feet = tile.y * TILE + 14
    return [
      {
        name: `tide-${spot}`,
        sheet: `washed-up-${beach}`,
        x,
        feet,
        looks: (look) => {
          const [kind, id] = look.split(' ') as [string, string]
          return kind === 'find' ? paintFind(id) : paintBit(id, beach === 'sandbank')
        },
        now: moment => lookOf(moment, beach, spot),
      },
      {
        name: `glint-${spot}`,
        sheet: 'glint',
        x: x + 1,
        feet: feet + 0.05,
        looks: { small: () => paintGlint(false), big: () => paintGlint(true) },
        now: (moment) => {
          const turn = (moment.now + spot * 1.7) % 6
          return moment.isCalm || turn > 0.45 || moment.lamps > 0.5 || !lookOf(moment, beach, spot) ? null : turn > 0.15 && turn < 0.3 ? 'big' : 'small'
        },
        at: () => ({ x: 0, y: -6 }),
      },
    ]
  })
}
