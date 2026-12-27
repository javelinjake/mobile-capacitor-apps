import type { Thing } from './how'
import { grain, slab } from '@/world/art/mat/blocks'
import { STUFF } from '@/world/art/mat/carve'
import { hole } from '@/world/art/mat/holes'
import { runner } from '@/world/art/mat/longs'
import { drawnWheel, pumpFlap, slat } from '@/world/art/mat/other-light'
import { hollow, round } from '@/world/art/mat/rounds'
import { inside, lying, outside } from './how'

const { steel, brass, wood } = STUFF

/** What there is to measure in The Other Light, by the part and then the size. */
export const OTHER_LIGHT_THINGS: Record<string, Thing> = {
  'shutter-slats slat': lying(slat),
  'shutter-slats frame': inside(hole({ in: 'plate', stuff: brass, cut: 'slot' })),
  'code-wheel card': outside(drawnWheel),
  'chart-clips board': outside(slab(wood, grain)),
  'pump-flap flap': outside(pumpFlap),
  'pump-flap hinge': outside(round(steel, hollow(0.2, steel[2]))),
  'fog-horn-reed reed': lying(runner),
  'mooring-ring ring': outside(round(steel, hollow(0.7, steel[3]))),
}
