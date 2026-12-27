import type { Thing } from './how'
import { grain, slab } from '@/world/art/mat/blocks'
import { STUFF } from '@/world/art/mat/carve'
import { grained, hole } from '@/world/art/mat/holes'
import { hollow, rings, round } from '@/world/art/mat/rounds'
import { inside, outside } from './how'

const { steel, wood, blue } = STUFF

/** What comes in the envelope, by the part and then the size, where it isn’t like anything in the village. */
export const AWAY_THINGS: Record<string, Thing> = {
  'piano-feet foot': outside(round(wood, rings)),
  'rocking-horse-ear slot': inside(hole({ in: 'plate', stuff: wood, cut: 'slot', fleck: grained })),
  'button-dividers shelf': outside(slab(wood, grain)),
  'globe-ring ring': outside(round(blue, hollow(0.8, blue[3]))),
  'chime-hook ring': outside(round(steel, hollow(0.7, steel[3]))),
}
